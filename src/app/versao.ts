// Novo Cerne: qual versão do app e da agenda está em uso. No molde de modoJogo.ts:
// vale na hora, fica no aparelho (para não piscar ao abrir) e em preferencias,
// para chegar ao outro aparelho. Trocar não apaga nada: os dados são os mesmos.
import { useSyncExternalStore } from "react";
import type { Sync } from "../dados/sync";

export type VersaoApp = "antigo" | "novo";
export type VersaoAgenda = "antiga" | "nova";
export interface Versoes { app: VersaoApp; agenda: VersaoAgenda }

const CHAVE = "cerne.versao";
const PADRAO: Versoes = { app: "antigo", agenda: "antiga" };
const ouvintes = new Set<() => void>();

export const ehVersaoApp = (v: unknown): v is VersaoApp => v === "antigo" || v === "novo";
export const ehVersaoAgenda = (v: unknown): v is VersaoAgenda => v === "antiga" || v === "nova";

function lerAparelho(): Versoes {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE) ?? "null") as Partial<Versoes> | null;
    return { app: ehVersaoApp(s?.app) ? s!.app! : PADRAO.app, agenda: ehVersaoAgenda(s?.agenda) ? s!.agenda! : PADRAO.agenda };
  } catch { return PADRAO; }
}
let atual: Versoes = typeof window === "undefined" ? PADRAO : lerAparelho();

/** Troca no aparelho (sem gravar no servidor). */
export function aplicarVersoes(novas: Partial<Versoes>) {
  const prox = { app: ehVersaoApp(novas.app) ? novas.app : atual.app, agenda: ehVersaoAgenda(novas.agenda) ? novas.agenda : atual.agenda };
  if (prox.app === atual.app && prox.agenda === atual.agenda) return;
  atual = prox;
  try { localStorage.setItem(CHAVE, JSON.stringify(atual)); } catch { /* modo privado */ }
  if (typeof document !== "undefined") document.documentElement.dataset.versao = atual.app;
  ouvintes.forEach((f) => f());
}

const assinar = (f: () => void) => { ouvintes.add(f); return () => ouvintes.delete(f); };
const ler = () => atual;

/** A versão do app e da agenda em uso, atualizada na hora. */
export const useVersoes = () => useSyncExternalStore(assinar, ler, ler);

/** Troca e grava em preferencias, para chegar ao outro aparelho. */
export function escolherVersoes(sync: Sync | null, novas: Partial<Versoes>) {
  aplicarVersoes(novas);
  if (sync) {
    void sync.gravar("preferencias", {
      id: sync.userId,
      ...(novas.app ? { versao_app: novas.app } : {}),
      ...(novas.agenda ? { versao_agenda: novas.agenda } : {}),
    });
  }
}

export const FRASE_VERSOES = "Os dados são os mesmos nas duas versões. Trocar não apaga nada.";
