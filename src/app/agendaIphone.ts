// Janela 1 · J1e: o link da Agenda no iPhone. O token é gerado aqui, aparece só neste
// aparelho (guardado no localStorage) e o servidor guarda só o hash SHA-256 (tokens_agenda).
import { SUPABASE_URL, supabase } from "../dados/supabase";

export const ENDERECO_AGENDA = `${SUPABASE_URL}/functions/v1/agenda`;
const CHAVE_LOCAL = "cerne.agenda.link";

async function sha256(texto: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
}
function novoToken() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const linkHttps = (token: string) => `${ENDERECO_AGENDA}?t=${token}`;
export const linkWebcal = (link: string) => link.replace(/^https?:\/\//, "webcal://");

export interface TokenAgenda { id: string; criado_em: string; revogado_em: string | null }

/** O link guardado neste aparelho, se for o do token ativo. */
export function linkLocal(idAtivo: string | undefined): string | null {
  if (!idAtivo) return null;
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE_LOCAL) ?? "null") as { id: string; link: string } | null;
    return s && s.id === idAtivo ? s.link : null;
  } catch { return null; }
}

export async function listarTokensAgenda(): Promise<TokenAgenda[]> {
  if (!supabase) throw new Error("Sem conexão com o servidor.");
  const { data, error } = await supabase.from("tokens_agenda").select("id, criado_em, revogado_em").order("criado_em", { ascending: false });
  if (error) throw error;
  return data as TokenAgenda[];
}

/** Revoga os links ativos e cria um novo. Devolve o link https (fica guardado neste aparelho). */
export async function trocarLinkAgenda(ativos: TokenAgenda[]): Promise<string> {
  if (!supabase) throw new Error("Sem conexão com o servidor.");
  const agora = new Date().toISOString();
  for (const t of ativos.filter((x) => !x.revogado_em)) {
    const { error } = await supabase.from("tokens_agenda").update({ revogado_em: agora, atualizado_em: agora }).eq("id", t.id);
    if (error) throw error;
  }
  const token = novoToken();
  const id = crypto.randomUUID();
  const { error } = await supabase.from("tokens_agenda").insert({ id, hash: await sha256(token), criado_em: agora, atualizado_em: agora });
  if (error) throw error;
  const link = linkHttps(token);
  try { localStorage.setItem(CHAVE_LOCAL, JSON.stringify({ id, link })); } catch { /* sem armazenamento: o link aparece só agora */ }
  return link;
}
