// Regras da função `parear` (conectar outro aparelho por código), sem Supabase dentro:
// o index.ts liga as dependências de verdade; os testes ligam o banco local.
// Nada daqui vai para o log: nem código, nem hash, nem token, nem e-mail.

export const ORIGENS_PAREAR = ["https://lucassszymczak.github.io", "http://localhost:5173"];
export const VALIDADE_MS = 5 * 60_000;
/** A mesma resposta para código errado, vencido, usado ou morto por erros. */
export const ERRO_CODIGO = "Esse código não vale mais.";

export interface DepsParear {
  /** id do usuário dono da sessão, ou null */
  usuarioDoToken(token: string): Promise<string | null>;
  /** guardar_codigo_aparelho: false se passou de 10 por hora */
  guardar(user: string, hash: string): Promise<boolean>;
  /** usar_codigo_aparelho: o dono, ou null */
  usar(hash: string): Promise<string | null>;
  emailDe(user: string): Promise<string | null>;
  /** generateLink magiclink: o hashed_token (não envia e-mail) */
  tokenDeEntrada(email: string): Promise<string | null>;
  sortearBytes?(n: number): Uint8Array;
  agora?(): number;
}

/** 8 algarismos sem viés: bytes de 250 a 255 são descartados (250 é o maior múltiplo de 10 que cabe num byte). */
export function sortearCodigo(sortearBytes: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  let codigo = "";
  while (codigo.length < 8) {
    for (const b of sortearBytes(16)) {
      if (b < 250 && codigo.length < 8) codigo += String(b % 10);
    }
  }
  return codigo;
}

/** Aceita "4821 7396" e "4821-7396"; devolve os 8 algarismos ou null. */
export function limparCodigo(texto: unknown) {
  if (typeof texto !== "string") return null;
  const s = texto.replace(/[\s-]/g, "");
  return /^\d{8}$/.test(s) ? s : null;
}

export async function sha256(texto: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
}

export function corsParear(req: Request): Record<string, string> {
  const origem = req.headers.get("origin") ?? "";
  return ORIGENS_PAREAR.includes(origem)
    ? { "Access-Control-Allow-Origin": origem, "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" }
    : {};
}

export function criarParear(deps: DepsParear) {
  const agora = deps.agora ?? Date.now;
  const resp = (req: Request, status: number, corpo: unknown) =>
    new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...corsParear(req) } });

  return async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { "Cache-Control": "no-store", ...corsParear(req) } });
    if (req.method !== "POST") return resp(req, 405, { erro: "Método não aceito." });
    let corpo: { acao?: unknown; codigo?: unknown };
    try { corpo = await req.json(); } catch { return resp(req, 400, { erro: "Pedido inválido." }); }

    if (corpo?.acao === "gerar") {
      const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
      const user = token ? await deps.usuarioDoToken(token) : null;
      if (!user) return resp(req, 401, { erro: "Entre na sua conta para gerar o código." });
      const codigo = sortearCodigo(deps.sortearBytes);
      const ok = await deps.guardar(user, await sha256(codigo));
      if (!ok) return resp(req, 429, { erro: "Muitos códigos nesta hora. Tente mais tarde." });
      return resp(req, 200, { codigo, expira_em: new Date(agora() + VALIDADE_MS).toISOString() });
    }

    if (corpo?.acao === "usar") {
      const codigo = limparCodigo(corpo.codigo);
      if (!codigo) return resp(req, 400, { erro: ERRO_CODIGO });
      const dono = await deps.usar(await sha256(codigo));
      if (!dono) return resp(req, 401, { erro: ERRO_CODIGO });
      const email = await deps.emailDe(dono);
      const token_hash = email ? await deps.tokenDeEntrada(email) : null;
      if (!token_hash) return resp(req, 500, { erro: "Não deu para conectar agora." });
      return resp(req, 200, { token_hash });
    }

    return resp(req, 400, { erro: "Pedido inválido." });
  };
}
