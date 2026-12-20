// Sessão: quem está logado e a sincronização desse usuário.
// A sessão fica guardada no aparelho, então o app abre mesmo sem internet.
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../dados/supabase";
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
