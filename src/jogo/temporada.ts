// Temporada, rodadas e estações.
import { diasEntre, domingoDe, somarDias } from "./datas";
import type { Dia, Temporada } from "./tipos";

/** Tamanho de referência: as regras do jogo foram escritas para 12 rodadas. */
export const RODADAS_POR_TEMPORADA = 12;
/** Limites do tamanho livre (decisão do Lucas, 22/12). */
export const RODADAS_MINIMAS = 4;
export const RODADAS_MAXIMAS = 26;

/** Quantas rodadas (semanas) a temporada tem, pelas datas de início e fim. */
export const rodadasDaTemporada = (t: Pick<Temporada, "inicio" | "fim">) =>
  Math.max(1, Math.round((diasEntre(t.inicio, t.fim) + 1) / 7));

/** Um número das regras de 12 rodadas, proporcional ao tamanho da temporada (mínimo 1). */
export const proporcional = (valor: number, total: number) =>
  Math.max(1, Math.round((valor * total) / RODADAS_POR_TEMPORADA));

/** Antes do início da temporada: tudo funciona, mas nada conta para ela. */
export const emPreTemporada = (t: Temporada, dia: Dia) => dia < t.inicio;
export const dentroDaTemporada = (t: Temporada, dia: Dia) => dia >= t.inicio && dia <= t.fim;

/** Número da rodada (1 ao total) do dia, ou null fora da temporada. */
export function rodadaDoDia(t: Temporada, dia: Dia): number | null {
  if (!dentroDaTemporada(t, dia)) return null;
  return Math.floor(diasEntre(t.inicio, dia) / 7) + 1;
}

/** O domingo que abre a rodada n. */
export const domingoDaRodada = (t: Temporada, n: number): Dia => somarDias(t.inicio, (n - 1) * 7);
export const sabadoDaRodada = (t: Temporada, n: number): Dia => somarDias(t.inicio, (n - 1) * 7 + 6);

/** Rodada da semana que começa no domingo dado. */
export const rodadaDoDomingo = (t: Temporada, domingo: Dia) => rodadaDoDia(t, domingoDe(domingo));

/** "dia 18 de 84 da temporada" */
export function diaDaTemporada(t: Temporada, dia: Dia) {
  return { dia: diasEntre(t.inicio, dia) + 1, total: diasEntre(t.inicio, t.fim) + 1 };
}

export const ehSemanaLeve = (t: Temporada, rodada: number) => t.semanas_leves.includes(rodada);

/** Meta da rodada: 5 dias vencidos; 3 nas semanas leves. */
export const META_NORMAL = 5, META_LEVE = 3;
export const metaDaRodada = (t: Temporada, rodada: number) => (ehSemanaLeve(t, rodada) ? META_LEVE : META_NORMAL);

export type Estacao = "verao" | "outono" | "inverno" | "primavera";

const ORDEM_ESTACOES: readonly Estacao[] = ["verao", "outono", "inverno", "primavera"];

/**
 * Estação simulada: as rodadas se dividem em 4 partes iguais (em 12 rodadas,
 * 3 cada), recomeçando no verão em toda temporada.
 */
export function estacaoDaRodada(rodada: number, total = RODADAS_POR_TEMPORADA): Estacao {
  const i = Math.floor(((Math.max(1, rodada) - 1) * 4) / Math.max(1, total));
  return ORDEM_ESTACOES[Math.min(3, i)];
}

/** A estação muda no domingo da primeira rodada de cada parte (em 12: rodadas 4, 7 e 10). */
export const estacaoMudaNaRodada = (rodada: number, total = RODADAS_POR_TEMPORADA) =>
  rodada > 1 && estacaoDaRodada(rodada, total) !== estacaoDaRodada(rodada - 1, total);
