// Novo Cerne: nota de vida. A nota é do Lucas, de 1 a 10 por área, uma vez por mês.
import { AREAS } from "./tipos";
import type { Area, Dia } from "./tipos";

export interface AvaliacaoVida { mes: Dia; area: Area; nota: number }

const primeiroDoMes = (dia: Dia) => `${dia.slice(0, 7)}-01`;

/** As notas de um mês, por área. */
export function notasDoMes(avaliacoes: AvaliacaoVida[], mes: Dia): Partial<Record<Area, number>> {
  const r: Partial<Record<Area, number>> = {};
  for (const a of avaliacoes) if (a.mes === mes) r[a.area] = a.nota;
  return r;
}

/**
 * O que aparece no Hoje: a nota da última avaliação completa (média × 10, arredondada);
 * sem nenhuma completa, quantas áreas o mês atual já tem ("5/8").
 */
export function notaDeVida(avaliacoes: AvaliacaoVida[], hoje: Dia): { nota: number | null; avaliadas: number; total: number } {
  const meses = [...new Set(avaliacoes.map((a) => a.mes))].filter((m) => m <= primeiroDoMes(hoje)).sort().reverse();
  for (const m of meses) {
    const n = notasDoMes(avaliacoes, m);
    const vals = AREAS.map((a) => n[a]).filter((x): x is number => x != null);
    if (vals.length === AREAS.length) return { nota: Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 10), avaliadas: vals.length, total: AREAS.length };
  }
  const atual = Object.keys(notasDoMes(avaliacoes, primeiroDoMes(hoje))).length;
  return { nota: null, avaliadas: atual, total: AREAS.length };
}
