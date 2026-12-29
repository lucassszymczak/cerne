// Tema (= luz da cena) e "Reduzir animações": valem na hora, ficam no aparelho
// (para não piscar ao abrir) e em preferencias, para chegar ao outro aparelho.
import { useSyncExternalStore } from "react";
import type { Sync } from "../dados/sync";
import { TEMAS, type Tema } from "../floresta/cena";
import { aplicarFundo, fundoEscolhido } from "./fundo";

const CHAVE_TEMA = "cerne.tema";
const CHAVE_REDUZIR = "cerne.reduzir";
const raiz = () => document.documentElement;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

export const ehTema = (t: unknown): t is Tema => TEMAS.some((x) => x.tema === t);

export function aplicarTema(t: Tema) {
  if (raiz().dataset.tema === t) return;
  raiz().dataset.tema = t;
  try { localStorage.setItem(CHAVE_TEMA, t); } catch { /* modo privado */ }
  const bg0 = TEMAS.find((x) => x.tema === t)!.bg0;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", bg0));
  avisar();
}

export function aplicarReduzir(sim: boolean) {
  const atual = raiz().dataset.reduzir === "sim";
  if (atual === sim) return;
  if (sim) raiz().dataset.reduzir = "sim";
  else delete raiz().dataset.reduzir;
  try { localStorage.setItem(CHAVE_REDUZIR, sim ? "sim" : "nao"); } catch { /* modo privado */ }
  avisar();
}

const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};
const ler = () => `${raiz().dataset.tema ?? "brasa"}|${raiz().dataset.reduzir === "sim" ? 1 : 0}`;

/** Tema e reduzir em uso; atualiza quando mudam. */
export function useAparencia() {
  const v = useSyncExternalStore(assinar, ler, ler);
  const [tema, r] = v.split("|");
  return { tema: (ehTema(tema) ? tema : "brasa") as Tema, reduzir: r === "1" };
}

/** Escolher um tema traz o fundo dele (Novo Cerne): o fundo escolhido à mão é limpo. */
export function escolherTema(sync: Sync | null, t: Tema, comFundo = fundoEscolhido() != null) {
  aplicarTema(t);
  aplicarFundo(null);
  if (sync) void sync.gravar("preferencias", comFundo ? { id: sync.userId, tema: t, fundo: null } : { id: sync.userId, tema: t });
}

export function escolherReduzir(sync: Sync | null, sim: boolean) {
  aplicarReduzir(sim);
  if (sync) void sync.gravar("preferencias", { id: sync.userId, reduzir_animacoes: sim });
}

/** Animações valem? (prefers-reduced-motion ou o interruptor do app) */
export const animacoesLigadas = () =>
  !(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || raiz().dataset.reduzir === "sim");
