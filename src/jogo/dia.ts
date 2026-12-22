// Dia vencido, Top 3, rotina mínima e coringas.
import { diaLocal, mesDe, somarDias } from "./datas";
import type { Coringa, Dia, Missao, RegistroRotina, Registros, Rotina } from "./tipos";
import { rotinasNoDia } from "./versoes";

export const CORINGAS_POR_MES = 2;

/** Top 3 de hoje: posições 1, 2 e 3 do dia. A posição 1 é a missão principal. */
export function top3(missoes: Missao[], dia: Dia): [Missao | null, Missao | null, Missao | null] {
  const em = (p: number) =>
    missoes.find((m) => m.data_planejada === dia && m.posicao_top3 === p && m.status !== "arquivada") ?? null;
  return [em(1), em(2), em(3)];
}

export const missaoPrincipal = (missoes: Missao[], dia: Dia) => top3(missoes, dia)[0];

/** A missão principal do dia foi concluída até o fim do dia. */
export function principalConcluida(missoes: Missao[], dia: Dia) {
  const m = missaoPrincipal(missoes, dia);
  return !!m && m.status === "feita" && !!m.feita_em && diaLocal(m.feita_em) <= dia;
}

/**
 * A versão feita de uma rotina num registro. Rotina com quantidade (Leitura):
 * completa a partir da quantidade completa, mínima a partir da mínima; abaixo, não conta.
 */
export function versaoFeita(rotina: Rotina, reg: RegistroRotina | undefined): "completa" | "minima" | null {
  if (!reg) return null;
  if (rotina.unidade && rotina.quantidade_minima != null) {
    const q = reg.quantidade ?? 0;
    if (rotina.quantidade_completa != null && q >= rotina.quantidade_completa) return "completa";
    return q >= rotina.quantidade_minima ? "minima" : null;
  }
  return reg.versao;
}

export function registroDoDia(registros: RegistroRotina[], rotinaId: string, dia: Dia) {
  return registros.find((r) => r.rotina_id === rotinaId && r.data === dia);
}

export const rotinaFeita = (r: Registros, rotina: Rotina, dia: Dia) =>
  versaoFeita(rotina, registroDoDia(r.registros, rotina.id, dia)) !== null;

/** As rotinas que contam para o dia vencido (de 1 a 3). */
export const rotinasMinimas = (rotinas: Rotina[]) => rotinas.filter((x) => x.ativa && x.conta_para_o_dia);

/** As rotinas que contavam para o dia vencido em `dia`, pela versão daquele dia. */
export const rotinasMinimasNoDia = (r: Registros, dia: Dia) => rotinasMinimas(rotinasNoDia(r.rotinas, r.versoes, dia));

export function statusDoDia(r: Registros, dia: Dia) {
  const minimas = rotinasMinimasNoDia(r, dia);
  const feitas = minimas.filter((x) => rotinaFeita(r, x, dia)).length;
  const principal = principalConcluida(r.missoes, dia);
  const coringa = r.coringas.some((c) => c.data_coberta === dia);
  const semCoringa = principal && feitas === minimas.length;
  return {
    principal,
    rotinaMinima: { feitas, total: minimas.length },
    coringa,
    /** Vencido sem o coringa. */
    vencidoPorMerito: semCoringa,
    /** Vencido (com ou sem coringa): é o que conta para a rodada, o ouro e a árvore. */
    vencido: semCoringa || coringa,
  };
}

export const diaVencido = (r: Registros, dia: Dia) => statusDoDia(r, dia).vencido;

/** Coringas usados no mês civil do dia coberto. */
export const coringasUsadosNoMes = (coringas: Coringa[], mes: string) =>
  coringas.filter((c) => mesDe(c.data_coberta) === mes).length;

export const coringasDisponiveis = (coringas: Coringa[], mes: string) =>
  Math.max(0, CORINGAS_POR_MES - coringasUsadosNoMes(coringas, mes));

/**
 * Pode usar o coringa para `dia` hoje? Só num dia não vencido, no próprio dia ou
 * no seguinte, e com coringa sobrando no mês do dia coberto.
 */
export function podeUsarCoringa(r: Registros, dia: Dia, hoje: Dia): { pode: boolean; motivo?: string } {
  if (hoje !== dia && hoje !== somarDias(dia, 1)) return { pode: false, motivo: "O coringa vale para hoje ou ontem." };
  const s = statusDoDia(r, dia);
  if (s.coringa) return { pode: false, motivo: "Este dia já tem coringa." };
  if (s.vencidoPorMerito) return { pode: false, motivo: "Este dia já está vencido." };
  if (coringasDisponiveis(r.coringas, mesDe(dia)) === 0)
    return { pode: false, motivo: "Os 2 coringas deste mês já foram usados." };
  return { pode: true };
}
