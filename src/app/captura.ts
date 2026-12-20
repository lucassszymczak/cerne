// Token pessoal do Atalho: gerado aqui, mostrado uma única vez e guardado no
// servidor só como hash SHA-256. Pode ser revogado.
import { SUPABASE_URL, supabase } from "../dados/supabase";

export const ENDERECO_CAPTURA = `${SUPABASE_URL}/functions/v1/captura`;

export async function sha256(texto: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** 32 bytes aleatórios em base64url (43 caracteres). */
export function novoToken() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export interface TokenInfo { id: string; criado_em: string; revogado_em: string | null }

export async function listarTokens(): Promise<TokenInfo[]> {
  if (!supabase) throw new Error("Sem conexão com o servidor.");
  const { data, error } = await supabase.from("tokens_captura").select("id, criado_em, revogado_em").order("criado_em", { ascending: false });
  if (error) throw error;
  return data as TokenInfo[];
}

/** Gera um token novo. O texto volta só aqui; o servidor guarda o hash. */
export async function gerarToken() {
  if (!supabase) throw new Error("Sem conexão com o servidor.");
  const token = novoToken();
  const agora = new Date().toISOString();
  const { error } = await supabase.from("tokens_captura").insert({ id: crypto.randomUUID(), hash: await sha256(token), criado_em: agora, atualizado_em: agora });
  if (error) throw error;
  return token;
}

export async function revogarToken(id: string) {
  if (!supabase) throw new Error("Sem conexão com o servidor.");
  const agora = new Date().toISOString();
  const { error } = await supabase.from("tokens_captura").update({ revogado_em: agora, atualizado_em: agora }).eq("id", id);
  if (error) throw error;
}
