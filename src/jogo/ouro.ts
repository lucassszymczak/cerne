// Ouro: ganhos, gastos, cupons e saldo.
import { diaLocal, diasEntre, somarDias } from "./datas";
import { diaVencido } from "./dia";
import { OURO_DO_PREMIO } from "./bau";
import { dentroDaTemporada } from "./temporada";
import type { Bau, Cupom, Dia, Registros, Resgate, Temporada } from "./tipos";

export const OURO = { diaVencido: 10, rodadaVencida: 30, projetoConcluido: 50 } as const;
export const OURO_DO_MARCO: Record<number, number> = { 4: 100, 8: 150 };

export interface EntradaOuro {
  temporada: Temporada;
  registros: Registros;
  rodadasVencidas: number;
  /** Semanas (4, 8, 12) dos marcos liberados. */
  marcosLiberados: number[];
  baus: Bau[];
  resgates: Resgate[];
  hoje: Dia;
}

/** Ouro da temporada. A pré-temporada não conta. */
export function ouroDaTemporada(e: EntradaOuro) {
  const t = e.temporada;
  const ultimo = e.hoje < t.fim ? e.hoje : t.fim;
  let diasVencidos = 0;
  for (let i = 0; i <= diasEntre(t.inicio, ultimo); i++) {
    if (diaVencido(e.registros, somarDias(t.inicio, i))) diasVencidos++;
  }
  const projetos = e.registros.projetos.filter(
    (p) => p.status === "concluido" && p.concluido_em && dentroDaTemporada(t, diaLocal(p.concluido_em)),
  ).length;
  const marcos = e.marcosLiberados.reduce((s, sem) => s + (OURO_DO_MARCO[sem] ?? 0), 0);
  const baus = e.baus
    .filter((b) => b.aberto_em && dentroDaTemporada(t, b.rodada))
    .reduce((s, b) => s + OURO_DO_PREMIO[b.premio], 0);
  const ganho =
    diasVencidos * OURO.diaVencido + e.rodadasVencidas * OURO.rodadaVencida + projetos * OURO.projetoConcluido + marcos + baus;
  const gasto = e.resgates
    .filter((r) => !r.desfeito_em && dentroDaTemporada(t, diaLocal(r.resgatado_em)))
    .reduce((s, r) => s + r.preco_pago, 0);
  return {
    ganho,
    gasto,
    /** Nunca negativo. */
    saldo: Math.max(0, ganho - gasto),
    detalhe: { diasVencidos, rodadasVencidas: e.rodadasVencidas, projetos, marcos, baus },
  };
}

/** Com cupom, o preço cai pela metade, arredondado para cima. */
export const precoComCupom = (preco: number) => Math.ceil(preco / 2);

/** O resgate só acontece se o saldo cobre o preço: o saldo nunca fica negativo. */
export function podeResgatar(saldo: number, preco: number, comCupom = false) {
  const final = comCupom ? precoComCupom(preco) : preco;
  return { pode: saldo >= final, preco: final, faltam: Math.max(0, final - saldo) };
}

export const DESFAZER_EM_MS = 24 * 3600_000;

/** O resgate pode ser desfeito em até 24 h. */
export const podeDesfazer = (r: Resgate, agora: Date) =>
  !r.desfeito_em && agora.getTime() - Date.parse(r.resgatado_em) <= DESFAZER_EM_MS;

/**
 * Cupom disponível: dentro da validade e sem uso. Se o resgate que o usou foi
 * desfeito, o cupom volta.
 */
export function cupomDisponivel(c: Cupom, resgates: Resgate[], hoje: Dia) {
  if (hoje > c.valido_ate) return false;
  if (!c.usado_em) return true;
  const r = resgates.find((x) => x.id === c.resgate_id);
  return !!r?.desfeito_em;
}
