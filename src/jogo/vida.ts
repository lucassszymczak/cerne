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

// ---------- Tela Vida (Etapa 3) ----------

/** Os meses avaliados (dia 1), do mais recente ao mais antigo, até o mês de `hoje`. */
export function mesesAvaliados(avaliacoes: AvaliacaoVida[], hoje: Dia): Dia[] {
  return [...new Set(avaliacoes.map((a) => a.mes))].filter((m) => m <= primeiroDoMes(hoje)).sort().reverse();
}

/** O mês avaliado antes de `mes` (o da linha pontilhada); null se não houver. */
export function mesAnteriorAvaliado(avaliacoes: AvaliacaoVida[], mes: Dia): Dia | null {
  return [...new Set(avaliacoes.map((a) => a.mes))].filter((m) => m < mes).sort().pop() ?? null;
}

/** Nota de vida de um mês completo (média × 10, arredondada); null se faltar área. */
export function notaDoMes(notas: Partial<Record<Area, number>>): number | null {
  const vals = AREAS.map((a) => notas[a]).filter((x): x is number => x != null);
  return vals.length === AREAS.length ? Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 10) : null;
}

/** "subiu 1", "caiu 2", "igual à última", "última: 6" (sem nota agora) ou "" (sem anterior). */
export function mudancaDaArea(atual: number | undefined, anterior: number | undefined): string {
  if (anterior == null) return "";
  if (atual == null) return `última: ${anterior}`;
  const d = atual - anterior;
  return d > 0 ? `subiu ${d}` : d < 0 ? `caiu ${-d}` : "igual à última";
}

/** A área que mais caiu desde o mês anterior avaliado (empate: a primeira na ordem fixa). */
export function areaQueMaisCaiu(atual: Partial<Record<Area, number>>, anterior: Partial<Record<Area, number>>): { area: Area; queda: number } | null {
  let melhor: { area: Area; queda: number } | null = null;
  for (const a of AREAS) {
    const n = atual[a], p = anterior[a];
    if (n == null || p == null || n >= p) continue;
    if (!melhor || p - n > melhor.queda) melhor = { area: a, queda: p - n };
  }
  return melhor;
}

/** A conclusão da tela Vida. */
export function conclusaoDaVida(atual: Partial<Record<Area, number>>, anterior: Partial<Record<Area, number>>):
  { tipo: "faltam"; faltam: number; frase: string } | { tipo: "caiu"; area: Area; frase: string } | { tipo: "nenhuma"; frase: string } {
  const faltam = AREAS.filter((a) => atual[a] == null).length;
  if (faltam > 0) return { tipo: "faltam", faltam, frase: faltam === 1 ? "Falta 1 para fechar a avaliação do mês." : `Faltam ${faltam} para fechar a avaliação do mês.` };
  const caiu = areaQueMaisCaiu(atual, anterior);
  return caiu ? { tipo: "caiu", area: caiu.area, frase: "Que tal uma missão nela no Top 3 de amanhã?" } : { tipo: "nenhuma", frase: "Nenhuma área caiu desde a última avaliação." };
}

/** A nota fica entre 1 e 10. */
export const notaValida = (n: number) => Math.min(10, Math.max(1, Math.round(n)));
