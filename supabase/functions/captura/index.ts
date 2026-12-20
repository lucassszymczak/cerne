// Edge Function `captura`: o Atalho do iPhone manda um título e ele entra na
// Caixa de entrada como missão (status entrada, origem atalho).
//
// POST com "Authorization: Bearer <token pessoal>" e corpo { "titulo": "..." }.
// - 201 sem corpo: criou a missão.
// - 401: token ausente, errado ou revogado.
// - 400: sem título. 405: outro método. 429: mais de 60 chamadas na hora.
//
// O token nunca é guardado: só o hash SHA-256 (tabela tokens_captura).
// A função não registra em log o título nem o token.
import { createClient } from "npm:@supabase/supabase-js@2";

const LIMITE_POR_HORA = 60;
const TITULO_MAX = 300;

async function sha256(texto: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

const resposta = (status: number) => new Response(null, { status });

Deno.serve(async (req) => {
  if (req.method !== "POST") return resposta(405);

  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (token.length < 32) return resposta(401);

  let titulo = "";
  try {
    const corpo = await req.json();
    titulo = typeof corpo?.titulo === "string" ? corpo.titulo.trim().slice(0, TITULO_MAX) : "";
  } catch {
    return resposta(400);
  }
  if (!titulo) return resposta(400);

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: dono, error: erroToken } = await sb
    .from("tokens_captura")
    .select("user_id")
    .eq("hash", await sha256(token))
    .is("revogado_em", null)
    .maybeSingle();
  if (erroToken) return resposta(500);
  if (!dono) return resposta(401);

  // limite: 60 capturas por hora, contadas pelas missões que vieram do Atalho
  const desde = new Date(Date.now() - 3600_000).toISOString();
  const { count, error: erroConta } = await sb
    .from("missoes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", dono.user_id)
    .eq("origem", "atalho")
    .gte("criado_em", desde);
  if (erroConta) return resposta(500);
  if ((count ?? 0) >= LIMITE_POR_HORA) return resposta(429);

  const agora = new Date().toISOString();
  const { error } = await sb.from("missoes").insert({
    id: crypto.randomUUID(),
    user_id: dono.user_id,
    titulo,
    status: "entrada",
    origem: "atalho",
    criado_em: agora,
    atualizado_em: agora,
  });
  if (error) return resposta(500);
  return resposta(201);
});
