// Passe da temporada e prêmio.
import { RODADAS_POR_TEMPORADA, proporcional } from "./temporada";
import type { Marco } from "./tipos";

/**
 * Marco liberado com as rodadas vencidas acumuladas; liberado não volta a ser bloqueado.
 * `semana` (4, 8 ou 12) identifica o marco; `semanaReal` e `rodadas_necessarias`
 * são proporcionais ao tamanho da temporada (em 12 rodadas, iguais aos gravados).
 */
export function marcosDoPasse(marcos: Marco[], rodadasVencidas: number, total = RODADAS_POR_TEMPORADA) {
  return [...marcos]
    .sort((a, b) => a.semana - b.semana)
    .map((m) => {
      const necessarias = proporcional(m.rodadas_necessarias, total);
      return {
        ...m,
        semanaReal: proporcional(m.semana, total),
        rodadas_necessarias: necessarias,
        liberado: !!m.liberado_em || rodadasVencidas >= necessarias,
        faltam: Math.max(0, necessarias - rodadasVencidas),
      };
    });
}

/** "Faltam 2 rodadas vencidas para o marco da semana 8" */
export function proximoMarco(marcos: Marco[], rodadasVencidas: number, total = RODADAS_POR_TEMPORADA) {
  return marcosDoPasse(marcos, rodadasVencidas, total).find((m) => !m.liberado) ?? null;
}

/** Rodadas vencidas para a versão completa do prêmio: 9 em 12, proporcional ao tamanho. */
export const RODADAS_PREMIO_COMPLETO = 9;
export const rodadasPremioCompleto = (total = RODADAS_POR_TEMPORADA) => proporcional(RODADAS_PREMIO_COMPLETO, total);

/** Prêmio da temporada: versão completa com as rodadas necessárias ou mais; senão, a mínima. */
export const versaoDoPremio = (rodadasVencidas: number, total = RODADAS_POR_TEMPORADA): "completa" | "minima" =>
  rodadasVencidas >= rodadasPremioCompleto(total) ? "completa" : "minima";
