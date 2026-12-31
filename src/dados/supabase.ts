import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Projeto Supabase "cerne" (sa-east-1). Endereço e chave PÚBLICA: podem ficar no
// app e no repositório, porque quem protege os dados é o RLS. A chave secreta
// (service role) nunca entra aqui.
const URL_PADRAO = "https://zexjafzvpgclbeqsjtjm.supabase.co";
const CHAVE_PUBLICA_PADRAO = "sb_publishable_L5x4fpnw-PMUnmK4tm5zPg_2_oPytxO";

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || URL_PADRAO;
const chave = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || CHAVE_PUBLICA_PADRAO;

export const SUPABASE_URL = url;
export const SUPABASE_CHAVE_PUBLICA = chave;
export const supabase: SupabaseClient | null = createClient(url, chave, {
  auth: { persistSession: true, autoRefreshToken: true },
});
