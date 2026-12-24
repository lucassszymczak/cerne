// Modo jogo (Etapa 8): o planner fica sempre ligado; o jogo tem um interruptor.
// Desligado só esconde: tudo continua sendo calculado a partir dos registros.
// Vale na hora, fica no aparelho (para não piscar ao abrir) e em preferencias,
// para chegar ao outro aparelho, como o tema.
import { useSyncExternalStore } from "react";
import type { Sync } from "../dados/sync";

const CHAVE = "cerne.jogo";
const ouvintes = new Set<() => void>();

const lerAparelho = (): boolean => {
  try { return localStorage.getItem(CHAVE) !== "nao"; } catch { return true; }
};
let atual = typeof window === "undefined" ? true : lerAparelho();

export function aplicarModoJogo(sim: boolean) {
  if (atual === sim) return;
  atual = sim;
  try { localStorage.setItem(CHAVE, sim ? "sim" : "nao"); } catch { /* modo privado */ }
  if (typeof document !== "undefined") document.documentElement.dataset.jogo = sim ? "sim" : "nao";
  ouvintes.forEach((f) => f());
}

const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};
const ler = () => atual;

/** true com o jogo ligado. */
export const useModoJogo = () => useSyncExternalStore(assinar, ler, ler);

export function escolherModoJogo(sync: Sync | null, sim: boolean) {
  aplicarModoJogo(sim);
  if (sync) void sync.gravar("preferencias", { id: sync.userId, modo_jogo: sim });
}

export const FRASE_JOGO_DESLIGADO = "Desligado: XP, ouro, rodadas e floresta ficam escondidos. A temporada continua contando.";
export const FRASE_TELA_DO_JOGO = "Esta tela é do modo jogo, que está desligado.";
