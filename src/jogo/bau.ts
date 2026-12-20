// Baú da rodada vencida.
import { somarDias } from "./datas";
import type { Dia, Premio, Temporada } from "./tipos";

export const PREMIOS: readonly Premio[] = ["ouro20", "ouro40", "cupom"];
export const OURO_DO_PREMIO: Record<Premio, number> = { ouro20: 20, ouro40: 40, cupom: 0 };

/** FNV-1a de 32 bits: o mesmo texto sempre dá o mesmo número. */
function hash(texto: string) {
  let h = 0x811c9dc5;
  for (const c of new TextEncoder().encode(texto)) {
    h ^= c;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** Sorteio fixo por semana: a semente é o usuário e o domingo da rodada. */
export const sorteioDoBau = (userId: string, domingo: Dia): Premio => PREMIOS[hash(`${userId}|${domingo}`) % 3];

/**
 * O baú só existe com a rodada vencida. Abre no fim de rodada (ritual feito)
 * ou, sem o ritual, a partir do domingo seguinte.
 */
export function bauPodeAbrir(rodadaVencida: boolean, ritualFeito: boolean, domingo: Dia, hoje: Dia) {
  return rodadaVencida && (ritualFeito || hoje >= somarDias(domingo, 7));
}

/** O cupom do baú vale até o fim da temporada. */
export const validadeDoCupom = (t: Temporada): Dia => t.fim;
