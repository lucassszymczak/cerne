// Sessão: quem está logado e a sincronização desse usuário.
// A sessão fica guardada no aparelho, então o app abre mesmo sem internet.
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL, supabase } from "../dados/supabase";
import { limparCodigo, VALIDADE_MS } from "../../supabase/functions/_compartilhado/parear";
import { Sync, type EstadoSync } from "../dados/sync";
import { escutarRealtime, remotoSupabase } from "../dados/remoto-supabase";

interface ValorSessao {
  carregando: boolean;
  sessao: Session | null;
  sync: Sync | null;
}

const Contexto = createContext<ValorSessao>({ carregando: true, sessao: null, sync: null });

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [carregando, setCarregando] = useState(!!supabase);
  const [sessao, setSessao] = useState<Session | null>(null);
  const [sync, setSync] = useState<Sync | null>(null);

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session);
      setCarregando(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_ev, s) => setSessao(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = sessao?.user.id;
  useEffect(() => {
    if (!supabase || !userId) return;
    const sb = supabase;
    let ativo = true;
    let pararRealtime = () => {};
    let s: Sync | null = null;
    const aoVoltar = () => void s?.sincronizar({ conferirApagados: true });
    const aoMostrar = () => document.visibilityState === "visible" && aoVoltar();

    void Sync.abrir(userId, remotoSupabase(sb)).then((novo) => {
      if (!ativo) return novo.fechar();
      s = novo;
      setSync(novo);
      pararRealtime = escutarRealtime(sb, novo);
      void novo.sincronizar({ conferirApagados: true });
      window.addEventListener("online", aoVoltar);
      document.addEventListener("visibilitychange", aoMostrar);
    });
    return () => {
      ativo = false;
      pararRealtime();
      window.removeEventListener("online", aoVoltar);
      document.removeEventListener("visibilitychange", aoMostrar);
      s?.fechar();
      setSync(null);
    };
  }, [userId]);

  return <Contexto.Provider value={{ carregando, sessao, sync }}>{children}</Contexto.Provider>;
}

export const useSessao = () => useContext(Contexto);

/** Estado da sincronização, atualizado na hora. */
export function useEstadoSync(sync: Sync | null): EstadoSync | null {
  return useSyncExternalStore(
    (fn) => (sync ? sync.assinar(fn) : () => {}),
    () => sync?.estado ?? null,
  );
}

export async function pedirCodigo(email: string) {
  if (!supabase) throw new Error("O Supabase ainda não foi configurado.");
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) throw error;
}

export async function confirmarCodigo(email: string, codigo: string) {
  if (!supabase) throw new Error("O Supabase ainda não foi configurado.");
  const { error } = await supabase.auth.verifyOtp({ email, token: codigo, type: "email" });
  if (error) throw error;
}

export async function sair() {
  await supabase?.auth.signOut();
}

// ---------- Conectar outro aparelho por código (função parear) ----------
// Cada aparelho fica com a própria sessão: o código vira um token de entrada que o aparelho
// novo troca por uma sessão sua (verifyOtp). Nunca se copia a sessão de um aparelho para outro.

export type MotivoParear = "sem-internet" | "codigo" | "limite" | "sessao" | "servidor";
export class ErroParear extends Error {
  constructor(readonly motivo: MotivoParear) { super(motivo); }
}

async function chamarParear(corpo: Record<string, unknown>, sessao?: string) {
  let r: Response;
  try {
    r = await fetch(`${SUPABASE_URL}/functions/v1/parear`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_CHAVE_PUBLICA, ...(sessao ? { Authorization: `Bearer ${sessao}` } : {}) },
      body: JSON.stringify(corpo),
    });
  } catch {
    throw new ErroParear("sem-internet");
  }
  if (r.ok) return r.json();
  throw new ErroParear(r.status === 400 || r.status === 401 ? (corpo.acao === "gerar" ? "sessao" : "codigo") : r.status === 429 ? "limite" : "servidor");
}

/** No aparelho conectado: um código de 8 algarismos, que vale 5 minutos e serve uma vez. */
export async function gerarCodigo(): Promise<{ codigo: string; expiraEm: Date }> {
  if (!supabase) throw new ErroParear("servidor");
  if (typeof navigator !== "undefined" && navigator.onLine === false) throw new ErroParear("sem-internet");
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new ErroParear("sessao");
  const pedido = Date.now();
  const r = (await chamarParear({ acao: "gerar" }, data.session.access_token)) as { codigo: string; expira_em: string };
  // os 5 minutos contam pelo relógio deste aparelho, a partir do pedido (um relógio adiantado não some com o código)
  return { codigo: r.codigo, expiraEm: new Date(pedido + VALIDADE_MS) };
}

/** No aparelho novo: troca o código por uma sessão própria deste aparelho. */
export async function usarCodigo(texto: string) {
  if (!supabase) throw new ErroParear("servidor");
  const codigo = limparCodigo(texto);
  if (!codigo) throw new ErroParear("codigo");
  const { token_hash } = (await chamarParear({ acao: "usar", codigo })) as { token_hash: string };
  const { error } = await supabase.auth.verifyOtp({ token_hash, type: "email" });
  if (error) throw new ErroParear("codigo");
}

/** Os outros aparelhos saem da conta; este continua. Eles podem levar até 1 hora para sair. */
export async function desconectarOutros() {
  if (!supabase) throw new ErroParear("servidor");
  const { error } = await supabase.auth.signOut({ scope: "others" });
  if (error) throw new ErroParear(navigator.onLine === false ? "sem-internet" : "servidor");
}
