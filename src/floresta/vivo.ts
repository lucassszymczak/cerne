// Floresta viva (Etapa 6b, docs/etapa6-cerne-vivo.md): balanço das árvores,
// mudança de fase e de estação vistas uma vez, e as posições fixas dos
// efeitos de clima. Funções puras, mais a memória do aparelho (localStorage).
import type { Estacao, FaseArvore } from "../jogo";
import { FATOR_FASE, PROPORCAO_FASE } from "./especies";
import type { Luz } from "./cena";

export const ORDEM_FASE: Record<FaseArvore, number> = { semente: 0, broto: 1, muda: 2, arvore: 3 };

/** Amplitude do balanço por fase, em graus (a semente fica parada). */
export const AMPLITUDE: Record<FaseArvore, number> = { arvore: 0.6, muda: 0.9, broto: 1.2, semente: 0 };

export interface Balanco { amp: number; dur: number; atraso: number }

/**
 * Balanço de uma árvore: amplitude da fase, ajustada pela luz (chuva × 1,6 e
 * duração × 0,8; neblina × 0,6), duração de 4,5 a 7 s e atraso negativo tirados
 * da variação, para cada árvore ter seu ritmo. Semente: null (parada).
 */
export function balancoDaArvore(fase: FaseArvore, variacao: number, luz: Luz): Balanco | null {
  let amp = AMPLITUDE[fase];
  if (!amp) return null;
  let dur = 4.5 + ((variacao % 251) / 250) * 2.5;
  if (luz === "chuva") { amp *= 1.6; dur *= 0.8; }
  if (luz === "neblina") amp *= 0.6;
  const atraso = -(((variacao * 7) % 997) / 997) * dur;
  return { amp: Math.round(amp * 100) / 100, dur: Math.round(dur * 100) / 100, atraso: Math.round(atraso * 100) / 100 };
}

/** Tamanho da imagem antiga quando a árvore muda de fase (a nova ocupa a caixa). */
export function tamanhoDaFaseAntiga(altura: number, nova: FaseArvore, antiga: FaseArvore) {
  const a = (altura * FATOR_FASE[antiga]) / FATOR_FASE[nova];
  return { altura: a, largura: a * PROPORCAO_FASE[antiga] };
}

// ---------- o que o aparelho já viu ----------

const CHAVE_FASES = "cerne.fasesVistas";
const CHAVE_ESTACAO = "cerne.estacaoVista";

function ler<T>(chave: string, padrao: T): T {
  try {
    const v = localStorage.getItem(chave);
    return v ? (JSON.parse(v) as T) : padrao;
  } catch {
    return padrao;
  }
}
function gravar(chave: string, valor: unknown) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); } catch { /* sem espaço: só deixa de animar */ }
}

export type FasesVistas = Record<string, FaseArvore>;
export const lerFasesVistas = (): FasesVistas => ler<FasesVistas>(CHAVE_FASES, {});

/**
 * Árvores cuja fase cresceu desde a última vez que o aparelho viu a floresta:
 * domingo → fase antiga. Árvore nunca vista não anima (só é registrada).
 */
export function mudancasDeFase(arvores: Array<{ domingo: string; fase: FaseArvore }>, vistas: FasesVistas): Map<string, FaseArvore> {
  const m = new Map<string, FaseArvore>();
  for (const a of arvores) {
    const antes = vistas[a.domingo];
    if (antes && ORDEM_FASE[a.fase] > ORDEM_FASE[antes]) m.set(a.domingo, antes);
  }
  return m;
}

/** Registra a fase de cada árvore; nunca volta uma fase vista para trás. */
export function registrarFases(arvores: Array<{ domingo: string; fase: FaseArvore }>) {
  const vistas = lerFasesVistas();
  let mudou = false;
  for (const a of arvores) {
    const antes = vistas[a.domingo];
    if (!antes || ORDEM_FASE[a.fase] > ORDEM_FASE[antes]) { vistas[a.domingo] = a.fase; mudou = true; }
  }
  if (mudou) gravar(CHAVE_FASES, vistas);
}

export const lerEstacaoVista = (): Estacao | null => ler<Estacao | null>(CHAVE_ESTACAO, null);
export const registrarEstacao = (e: Estacao) => gravar(CHAVE_ESTACAO, e);

// ---------- posições fixas dos efeitos (sempre as mesmas, sem sorteio) ----------

const fr = (i: number, a: number, b: number) => ((i * a + b) % 1000) / 1000;

/** 12 respingos no chão, abaixo do horizonte (fração do chão visível). */
export const RESPINGOS = Array.from({ length: 12 }, (_, i) => ({ x: 0.04 + fr(i, 379, 113) * 0.92, y: 0.12 + fr(i, 613, 271) * 0.8, atraso: (i * 0.37) % 1.6 }));

/** 4 gotas que escorrem pelo vidro. */
export const ESCORRENDO = [
  { x: 0.14, y: 0.1, dist: 90, dur: 5.5, atraso: -1.2 },
  { x: 0.42, y: 0.32, dist: 120, dur: 7, atraso: -4.1 },
  { x: 0.71, y: 0.16, dist: 70, dur: 4.5, atraso: -2.6 },
  { x: 0.88, y: 0.48, dist: 60, dur: 6, atraso: -0.4 },
];

/** 6 vaga-lumes abaixo do horizonte: caminho de 12 a 20 s, acende e apaga em 3 a 5 s. */
export const VAGALUMES = Array.from({ length: 6 }, (_, i) => ({
  x: 0.08 + fr(i, 457, 91) * 0.84, y: 0.15 + fr(i, 271, 433) * 0.6,
  caminho: 12 + (i * 1.6) % 8, piscar: 3 + (i * 0.7) % 2, atraso: -(i * 2.3) % 12,
  dx: 18 + (i * 11) % 26, dy: 10 + (i * 7) % 16,
}));

/** 14 grãos de poeira dourada no feixe de luz. */
export const POEIRA = Array.from({ length: 14 }, (_, i) => ({
  x: fr(i, 211, 37), y: fr(i, 769, 401), tam: 1.5 + ((i * 3) % 5) / 4, dur: 14 + (i * 1.3) % 10, atraso: -(i * 1.9) % 14,
}));
