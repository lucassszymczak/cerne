// Edge Function `agenda` (Janela 1 · J1e): a assinatura .ics do Calendário do iPhone.
//
// GET ?t=<token>. Sem cabeçalho de sessão (o Calendário não manda), por isso verify_jwt desligado.
// - 200 text/calendar: blocos de foco e missões com hora, dos últimos 30 dias aos próximos 60.
// - 404: token ausente, errado ou trocado. 429: mais de 120 chamadas na hora.
// O token nunca é guardado: só o hash SHA-256 (tabela tokens_agenda). O log não tem token nem títulos.
import { createClient } from "npm:@supabase/supabase-js@2";
import { contarChamada, eventosDaAgenda, gerarIcs, janelaDaAgenda } from "../_compartilhado/agenda.ts";

async function sha256(texto: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
}
const vazio = (status: number) => new Response(null, { status });

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

Deno.serve(async (req) => {
  if (req.method !== "GET" && req.method !== "HEAD") return vazio(405);
  try {
    const token = new URL(req.url).searchParams.get("t") ?? "";
    if (token.length < 32 || token.length > 100) return vazio(404);
    const { data: t, error } = await sb.from("tokens_agenda").select("id, user_id, janela_inicio, contagem")
      .eq("hash", await sha256(token)).is("revogado_em", null).maybeSingle();
    if (error) return vazio(500);
    if (!t) return vazio(404);

    const agora = new Date();
    const conta = contarChamada(t.janela_inicio, t.contagem, agora);
    if (!conta) return vazio(429);
    await sb.from("tokens_agenda").update({ ...conta, atualizado_em: agora.toISOString() }).eq("id", t.id);

    const j = janelaDaAgenda(agora);
    const [missoes, blocos] = await Promise.all([
      sb.from("missoes").select("id, titulo, status, area, data_planejada, hora").eq("user_id", t.user_id)
        .neq("status", "arquivada").gte("data_planejada", j.de).lte("data_planejada", j.ate).not("hora", "is", null),
      sb.from("blocos_foco").select("id, inicio, termino_previsto, area, missao_id, minutos_validos, atualizado_em").eq("user_id", t.user_id)
        .gte("termino_previsto", j.desde.toISOString()).lt("inicio", j.antes.toISOString()),
    ]);
    if (missoes.error || blocos.error) return vazio(500);
    // os títulos das missões dos blocos que não têm hora (o bloco mostra o título da missão)
    const faltam = [...new Set((blocos.data ?? []).map((b) => b.missao_id).filter((id): id is string => !!id))]
      .filter((id) => !(missoes.data ?? []).some((m) => m.id === id));
    const extras = faltam.length
      ? (await sb.from("missoes").select("id, titulo, status").eq("user_id", t.user_id).in("id", faltam)).data ?? []
      : [];
    // as missões extras servem só de nome do bloco: sem data e hora, não viram evento
    const ics = gerarIcs(eventosDaAgenda([...(missoes.data ?? []), ...extras.map((m) => ({ ...m, data_planejada: null, hora: null }))], blocos.data ?? [], agora), agora);
    return new Response(req.method === "HEAD" ? null : ics, {
      status: 200,
      headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, max-age=300", "Content-Disposition": 'inline; filename="cerne.ics"' },
    });
  } catch {
    console.log("erro na agenda");
    return vazio(500);
  }
});
