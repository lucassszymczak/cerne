// Edge Function `parear`: conectar outro aparelho por um código de 8 algarismos gerado no app.
// POST { acao: "gerar" } com a sessão no Authorization → { codigo, expira_em } (429 com mais de 10 por hora).
// POST { acao: "usar", codigo } sem sessão → { token_hash }, que o aparelho novo troca por uma sessão própria
// com verifyOtp. Nenhum e-mail é enviado. O banco guarda só o hash (tabela codigos_aparelho).
// verify_jwt desligado: o aparelho novo ainda não tem sessão; o "gerar" confere a sessão aqui.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsParear, criarParear } from "../_compartilhado/parear.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const parear = criarParear({
  async usuarioDoToken(token) {
    const { data } = await sb.auth.getUser(token);
    return data?.user?.id ?? null;
  },
  async guardar(user, hash) {
    const { data, error } = await sb.rpc("guardar_codigo_aparelho", { p_user: user, p_hash: hash });
    if (error) throw new Error("guardar");
    return data === true;
  },
  async usar(hash) {
    const { data, error } = await sb.rpc("usar_codigo_aparelho", { p_hash: hash });
    if (error) throw new Error("usar");
    return (data as string | null) ?? null;
  },
  async emailDe(user) {
    const { data } = await sb.auth.admin.getUserById(user);
    return data?.user?.email ?? null;
  },
  async tokenDeEntrada(email) {
    const { data, error } = await sb.auth.admin.generateLink({ type: "magiclink", email });
    if (error) return null;
    return data?.properties?.hashed_token ?? null;
  },
});

Deno.serve(async (req) => {
  try {
    return await parear(req);
  } catch {
    console.log("erro no parear");
    return new Response(JSON.stringify({ erro: "Não deu para conectar agora." }), {
      status: 500, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...corsParear(req) },
    });
  }
});
