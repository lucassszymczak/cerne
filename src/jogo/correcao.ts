// Prazo de correção (Etapa 7): hoje e ontem, o mesmo do coringa, desde que o baú
// da rodada ainda não tenha sido aberto. Fora do prazo, o que já rendeu XP ou ouro
// fica só para ver. Também as travas da missão feita e das datas da temporada.
import { diaLocal, diasEntre, domingoDe, somarDias } from "./datas";
import { RODADAS_MAXIMAS, RODADAS_MINIMAS, RODADAS_POR_TEMPORADA, domingoDaRodada, proporcional, rodadasDaTemporada } from "./temporada";
import type { Bau, Dia, Missao, Temporada } from "./tipos";

/** Frases das travas (docs/etapa7-ajustes.md, seção 6). */
export const FRASES_TRAVA = {
  foraDoPrazo: "Este dia já fechou. Dá para corrigir só hoje e ontem.",
  bauAberto: "O baú desta rodada já foi aberto, então os dias dela não mudam mais.",
  principalDeOntem: "A missão principal de ontem já estava escolhida. Ela pode ser concluída, mas não trocada.",
  inicioTravado: "A temporada já começou. Mudar o início refaria rodadas jogadas.",
  fimTravado: "A temporada já começou. Mudar o fim refaria as estações e os marcos.",
  semanaLeveTravada: "Esta semana já começou. A meta dela fica como estava.",
  rotinaMudou: "Vale a partir de hoje. Os dias anteriores contam pela regra antiga.",
  desativarRotina: "A rotina sai do Hoje a partir de hoje. Os dias anteriores continuam como estão.",
  rotinaComRegistros: "Esta rotina já tem dias registrados. Desative em vez de apagar, para o histórico ficar como está.",
  areaDoProjeto: "O projeto já tem fase concluída. A área fica, para o XP não trocar de lugar.",
  itemResgatado: "Este item já foi resgatado. Tire da loja em vez de apagar.",
  semVaga: "As 3 vagas estão ocupadas. Conclua ou arquive um projeto para reativar este.",
  corrigirOntem: "Marque o que você fez e esqueceu de anotar. Vale para hoje e ontem.",
} as const;

export interface Correcao { pode: boolean; motivo?: string }

/** Dá para corrigir `dia` hoje? Hoje e ontem, com o baú da rodada de `dia` ainda fechado. */
export function podeCorrigir(dia: Dia, hoje: Dia, baus: Pick<Bau, "rodada" | "aberto_em">[]): Correcao {
  if (dia > hoje || (dia !== hoje && dia !== somarDias(hoje, -1))) return { pode: false, motivo: FRASES_TRAVA.foraDoPrazo };
  const domingo = domingoDe(dia);
  if (baus.some((b) => b.rodada === domingo && b.aberto_em)) return { pode: false, motivo: FRASES_TRAVA.bauAberto };
  return { pode: true };
}

/**
 * Instante gravado ao concluir algo pelo prazo de correção: agora, se for hoje;
 * 21:00 de ontem (São Paulo), se for ontem. Assim conta no dia certo e o XP entra
 * no teto daquele dia.
 */
export const instanteDaCorrecao = (dia: Dia, hoje: Dia, agora: Date = new Date()) =>
  dia === hoje ? agora.toISOString() : `${dia}T21:00:00-03:00`;

export interface TravaMissao {
  /** Área, data, projeto, fase e Top 3 viram texto; título e notas continuam editáveis. */
  travada: boolean;
  podeApagar: boolean;
  podeReabrir: boolean;
  /** Dia em que foi feita (para a frase "Feita em <data>…"). */
  feitaNoDia?: Dia;
  motivo?: string;
}

/** O que a tela da missão deixa fazer. Só se apaga missão não feita. */
export function travaDaMissao(m: Pick<Missao, "status" | "feita_em">, hoje: Dia, baus: Pick<Bau, "rodada" | "aberto_em">[]): TravaMissao {
  if (m.status !== "feita") return { travada: false, podeApagar: true, podeReabrir: false };
  const feitaNoDia = m.feita_em ? diaLocal(m.feita_em) : hoje;
  const c = podeCorrigir(feitaNoDia, hoje, baus);
  return { travada: !c.pode, podeApagar: false, podeReabrir: c.pode, feitaNoDia, motivo: c.motivo };
}

/** A principal de ontem: se já existia, só pode ser concluída; sem ela, dá para escolher. */
export const podeTrocarPrincipal = (principalAtual: Missao | null) =>
  principalAtual ? { pode: false, motivo: FRASES_TRAVA.principalDeOntem } : { pode: true };

// ---------- Temporada ----------

/** O sábado que fecha uma temporada de `rodadas` semanas (12 → início + 83 dias). */
export const fimDaTemporada = (inicio: Dia, rodadas = RODADAS_POR_TEMPORADA): Dia => somarDias(inicio, rodadas * 7 - 1);

/** O fim escolhido: um sábado, de 4 a 26 rodadas depois do início, antes de a temporada começar. */
export function podeMudarFim(t: Pick<Temporada, "inicio" | "fim">, inicio: Dia, novo: Dia, hoje: Dia): Correcao {
  if (novo === t.fim && inicio === t.inicio) return { pode: true };
  if (hoje >= t.inicio) return { pode: false, motivo: FRASES_TRAVA.fimTravado };
  const dias = diasEntre(inicio, novo) + 1;
  if (dias % 7 !== 0) return { pode: false, motivo: "O fim é sempre num sábado." };
  const n = dias / 7;
  if (n < RODADAS_MINIMAS || n > RODADAS_MAXIMAS) return { pode: false, motivo: `A temporada tem de ${RODADAS_MINIMAS} a ${RODADAS_MAXIMAS} rodadas.` };
  return { pode: true };
}

/** Semanas leves padrão de um tamanho: 4 e 8 em 12, proporcionais. */
export const levesPadrao = (total: number) => [...new Set([proporcional(4, total), proporcional(8, total)])];

const ehDomingo = (dia: Dia) => domingoDe(dia) === dia;

/** O início só muda antes de a temporada começar, e só para um domingo de hoje em diante. */
export function podeMudarInicio(t: Pick<Temporada, "inicio">, novo: Dia, hoje: Dia): Correcao {
  if (hoje >= t.inicio) return { pode: false, motivo: FRASES_TRAVA.inicioTravado };
  if (!ehDomingo(novo)) return { pode: false, motivo: "O início é sempre num domingo." };
  if (novo < hoje) return { pode: false, motivo: "Escolha um domingo de hoje em diante." };
  return { pode: true };
}

/** Uma semana (rodada) que já começou fica travada para a semana leve. */
export const semanaJaComecou = (t: Pick<Temporada, "inicio">, semana: number, hoje: Dia) =>
  hoje >= domingoDaRodada(t as Temporada, semana);

/** Novas semanas leves, mantendo como estavam as semanas que já começaram. */
export function semanasLevesPermitidas(t: Temporada, pedidas: number[], hoje: Dia): number[] {
  const out = new Set<number>();
  for (let s = 1; s <= rodadasDaTemporada(t); s++) {
    const antes = t.semanas_leves.includes(s);
    const quer = pedidas.includes(s);
    if (semanaJaComecou(t, s, hoje) ? antes : quer) out.add(s);
  }
  return [...out].sort((a, b) => a - b);
}
