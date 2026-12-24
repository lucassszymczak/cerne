// Edge Function `avisos` (Janela 1): os avisos no celular, por Web Push.
//
// - POST com "x-cron-secret" (o agendamento, a cada minuto): manda o que venceu.
// - POST { "acao": "testar" } com o token da sessão: um aviso de teste para os
//   aparelhos de quem pediu, no máximo 5 por hora.
// - GET: devolve a chave pública VAPID (pública por natureza), para o app se inscrever.
//
// Os segredos ficam no Vault do projeto (cerne_cron_secret e cerne_vapid) e nunca
// saem daqui. O log só tem contagens: nunca títulos, endpoints ou chaves.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import {
  ApplicationServer, exportApplicationServerKey, exportVapidKeys, generateVapidKeys, importVapidKeys, PushMessageError, Urgency,
} from "jsr:@negrel/webpush@0.5.0";
import {
  AVISO_TESTE, JANELA_MIN, TESTES_POR_HORA, avisoDaMissao, avisoDoBilhete, avisosFixos, type Aviso,
} from "../_compartilhado/avisos.ts";
import { contasDevidas, missaoDaConta, vencimentoNoMes, type Conta } from "../_compartilhado/contas.ts";

const ASSUNTO = "https://lucassszymczak.github.io/cerne/";
const ORIGENS = ["https://lucassszymczak.github.io", "http://localhost:5173", "http://localhost:4173"];

const sb: SupabaseClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function cors(req: Request): Record<string, string> {
  const origem = req.headers.get("origin") ?? "";
  return ORIGENS.includes(origem)
    ? { "Access-Control-Allow-Origin": origem, "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", Vary: "Origin" }
    : {};
}
const json = (req: Request, status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json", ...cors(req) } });

/** Comparação em tempo constante, para o segredo não vazar pelo tempo de resposta. */
function iguais(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function segredo(nome: string): Promise<string | null> {
  const { data, error } = await sb.rpc("cerne_segredo", { nome });
  if (error) throw new Error("cofre indisponível");
  return (data as string | null) ?? null;
}

// ---------- Chaves VAPID: geradas na primeira vez e guardadas no Vault ----------
let servidor: ApplicationServer | null = null;
let chavePublica = "";

async function aplicacao(): Promise<ApplicationServer> {
  if (servidor) return servidor;
  let guardadas = await segredo("cerne_vapid");
  if (!guardadas) {
    const novas = await generateVapidKeys({ extractable: true });
    const exportadas = JSON.stringify(await exportVapidKeys(novas));
    const { error } = await sb.rpc("cerne_guardar_segredo", { nome: "cerne_vapid", valor: exportadas });
    if (error) throw new Error("cofre indisponível");
    guardadas = await segredo("cerne_vapid"); // relê: se duas chamadas correram juntas, vale a que ficou
  }
  const chaves = await importVapidKeys(JSON.parse(guardadas!), { extractable: true });
  chavePublica = await exportApplicationServerKey(chaves);
  servidor = await ApplicationServer.new({ contactInformation: ASSUNTO, vapidKeys: chaves });
  return servidor;
}

// ---------- Envio ----------
interface Inscricao { id: string; user_id: string; endpoint: string; p256dh: string; auth: string; falhas: number }

async function enviar(inscricoes: Inscricao[], aviso: Aviso): Promise<number> {
  const app = await aplicacao();
  const corpo = JSON.stringify({ titulo: aviso.titulo, corpo: aviso.corpo, url: aviso.url, tag: aviso.chave });
  let ok = 0;
  for (const i of inscricoes) {
    const agora = new Date().toISOString();
    try {
      await app.subscribe({ endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } })
        .pushTextMessage(corpo, { ttl: JANELA_MIN * 60, urgency: Urgency.High });
      ok++;
      await sb.from("push_inscricoes").update({ falhas: 0, ultimo_envio_em: agora, atualizado_em: agora }).eq("id", i.id);
    } catch (e) {
      const status = e instanceof PushMessageError ? e.response.status : 0;
      if (status === 404 || status === 410) {
        await sb.from("push_inscricoes").delete().eq("id", i.id); // o aparelho saiu: a inscrição não vale mais
      } else {
        await sb.from("push_inscricoes").update({ falhas: i.falhas + 1, atualizado_em: agora }).eq("id", i.id);
      }
    }
  }
  return ok;
}

/** Grava as chaves antes de enviar; só volta o que ainda não tinha sido enviado. */
async function reservar(userId: string, avisos: Aviso[]): Promise<Aviso[]> {
  if (avisos.length === 0) return [];
  const { data, error } = await sb.from("avisos_enviados")
    .upsert(avisos.map((a) => ({ user_id: userId, chave: a.chave })), { onConflict: "user_id,chave", ignoreDuplicates: true })
    .select("chave");
  if (error) throw new Error("falha ao reservar avisos");
  const novas = new Set((data ?? []).map((x: { chave: string }) => x.chave));
  return avisos.filter((a) => novas.has(a.chave));
}

// ---------- Contas do mês: a missão "Pagar <nome>" nasce no dia do aviso ----------
/** Cria as missões de conta que já deviam existir. Uma por conta e mês (o índice único garante). */
async function criarMissoesDasContas(agora: Date): Promise<number> {
  const { data, error } = await sb.from("contas").select("id, user_id, nome, dia_vencimento, avisar_dias, hora_aviso, ativa").eq("ativa", true);
  if (error) throw new Error("falha ao ler contas");
  const devidas = contasDevidas((data ?? []) as (Conta & { user_id: string })[], agora);
  if (devidas.length === 0) return 0;
  const { data: existentes, error: e2 } = await sb.from("missoes").select("conta_id, competencia")
    .in("conta_id", [...new Set(devidas.map((d) => d.conta.id))]);
  if (e2) throw new Error("falha ao ler missões de contas");
  const ja = new Set((existentes ?? []).map((m: { conta_id: string; competencia: string }) => `${m.conta_id}|${m.competencia}`));
  const novas = devidas
    .filter((d) => !ja.has(`${d.conta.id}|${d.competencia}`))
    .map((d) => {
      const userId = (d.conta as Conta & { user_id: string }).user_id;
      return { ...missaoDaConta(d.conta, d.competencia, userId), user_id: userId };
    });
  if (novas.length === 0) return 0;
  const { error: e3 } = await sb.from("missoes").upsert(novas, { onConflict: "id", ignoreDuplicates: true });
  if (e3) throw new Error("falha ao criar missões de contas");
  return novas.length;
}

// ---------- O minuto do agendamento ----------
async function rodarMinuto(agora: Date) {
  const { data: inscricoes, error } = await sb.from("push_inscricoes").select("id, user_id, endpoint, p256dh, auth, falhas");
  if (error) throw new Error("falha ao ler inscrições");
  const porUsuario = new Map<string, Inscricao[]>();
  for (const i of (inscricoes ?? []) as Inscricao[]) porUsuario.set(i.user_id, [...(porUsuario.get(i.user_id) ?? []), i]);

  // 1. as missões das contas do mês (antes dos avisos, para a do minuto já avisar)
  const criadas = await criarMissoesDasContas(agora);

  const desde = new Date(agora.getTime() - JANELA_MIN * 60000).toISOString();
  const ate = agora.toISOString();
  const recente = new Date(agora.getTime() - 40 * 86400000).toISOString().slice(0, 10);
  let enviados = 0;

  for (const [userId, aparelhos] of porUsuario) {
    const [pref, temporadas, rituais, missoes, notas, contas] = await Promise.all([
      sb.from("preferencias").select("avisos, modo_jogo").eq("user_id", userId).maybeSingle(),
      sb.from("temporadas").select("inicio, fim").eq("user_id", userId),
      sb.from("rituais").select("tipo, chave, concluido_em, notas").eq("user_id", userId).gte("chave", recente),
      sb.from("missoes").select("id, titulo, status, area, hora, lembrar_em, conta_id, competencia").eq("user_id", userId)
        .gt("lembrar_em", desde).lte("lembrar_em", ate),
      sb.from("notas").select("id, titulo, area, hora, lembrar_em, arquivada, missao_id").eq("user_id", userId)
        .gt("lembrar_em", desde).lte("lembrar_em", ate),
      sb.from("contas").select("id, dia_vencimento").eq("user_id", userId),
    ]);
    const vencimento = new Map((contas.data ?? []).map((c: { id: string; dia_vencimento: number }) => [c.id, c.dia_vencimento]));
    const avisos: Aviso[] = [
      ...avisosFixos(agora, pref.data?.avisos, rituais.data ?? [], temporadas.data ?? [], pref.data?.modo_jogo ?? true),
      ...(missoes.data ?? []).map((m) => {
        const dia = m.conta_id ? vencimento.get(m.conta_id) : undefined;
        return avisoDaMissao(m, agora, dia && m.competencia ? Number(vencimentoNoMes(dia, m.competencia).slice(8)) : null);
      }),
      ...(notas.data ?? []).map((n) => avisoDoBilhete(n, agora)),
    ].filter((a): a is Aviso => a !== null);

    for (const aviso of await reservar(userId, avisos)) {
      if (await enviar(aparelhos, aviso)) enviados++;
    }
  }
  console.log(`${enviados} avisos enviados · ${criadas} missões de contas criadas`);
}

// ---------- "Testar" ----------
async function testar(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  const { data: u } = await sb.auth.getUser(token);
  if (!u?.user) return json(req, 401, { erro: "sessão inválida" });
  const userId = u.user.id;
  const desde = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await sb.from("avisos_enviados").select("id", { count: "exact", head: true })
    .eq("user_id", userId).like("chave", "teste:%").gte("enviado_em", desde);
  if ((count ?? 0) >= TESTES_POR_HORA) return json(req, 429, { erro: "limite de testes" });
  const { data: aparelhos } = await sb.from("push_inscricoes").select("id, user_id, endpoint, p256dh, auth, falhas").eq("user_id", userId);
  if (!aparelhos?.length) return json(req, 404, { erro: "nenhum aparelho" });
  const aviso = { chave: `teste:${new Date().toISOString()}`, ...AVISO_TESTE };
  await reservar(userId, [aviso]);
  const enviados = await enviar(aparelhos as Inscricao[], aviso);
  console.log(`teste: ${enviados} de ${aparelhos.length} aparelhos`);
  return json(req, 200, { enviados, aparelhos: aparelhos.length });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  try {
    if (req.method === "GET") {
      await aplicacao();
      return json(req, 200, { chave: chavePublica });
    }
    if (req.method !== "POST") return json(req, 405, { erro: "método" });

    const cron = req.headers.get("x-cron-secret");
    if (cron !== null) {
      const certo = await segredo("cerne_cron_secret");
      if (!certo || !iguais(cron, certo)) return new Response(null, { status: 401 });
      await rodarMinuto(new Date());
      return new Response(null, { status: 204 });
    }

    const corpo = await req.json().catch(() => ({}));
    if (corpo?.acao === "testar") return await testar(req);
    return json(req, 400, { erro: "pedido" });
  } catch (e) {
    console.log(`erro: ${e instanceof Error ? e.message : "desconhecido"}`);
    return json(req, 500, { erro: "falha" });
  }
});
