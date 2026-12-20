// Temporada, rodadas e estações.
import { diasEntre, domingoDe, somarDias } from "./datas";
import type { Dia, Temporada } from "./tipos";

export const RODADAS_POR_TEMPORADA = 12;

/** Antes do início da temporada: tudo funciona, mas nada conta para ela. */
export const emPreTemporada = (t: Temporada, dia: Dia) => dia < t.inicio;
export const dentroDaTemporada = (t: Temporada, dia: Dia) => dia >= t.inicio && dia <= t.fim;

/** Número da rodada (1 a 12) do dia, ou null fora da temporada. */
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
export const metaDaRodada = (t: Temporada, rodada: number) => (ehSemanaLeve(t, rodada) ? 3 : 5);

export type Estacao = "verao" | "outono" | "inverno" | "primavera";

/** Estação simulada: 3 rodadas cada, recomeçando no verão em toda temporada. */
export function estacaoDaRodada(rodada: number): Estacao {
  if (rodada <= 3) return "verao";
  if (rodada <= 6) return "outono";
  if (rodada <= 9) return "inverno";
  return "primavera";
}

/** A estação muda no domingo das rodadas 4, 7 e 10 (aviso "Chegou o outono"). */
export const estacaoMudaNaRodada = (rodada: number) => rodada === 4 || rodada === 7 || rodada === 10;
