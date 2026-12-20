// Passe da temporada e prêmio.
import type { Marco } from "./tipos";

/** Marco liberado com as rodadas vencidas acumuladas; liberado não volta a ser bloqueado. */
export function marcosDoPasse(marcos: Marco[], rodadasVencidas: number) {
  return [...marcos]
    .sort((a, b) => a.semana - b.semana)
    .map((m) => ({
      ...m,
      liberado: !!m.liberado_em || rodadasVencidas >= m.rodadas_necessarias,
      faltam: Math.max(0, m.rodadas_necessarias - rodadasVencidas),
    }));
}

/** "Faltam 2 rodadas vencidas para o marco da semana 8" */
export function proximoMarco(marcos: Marco[], rodadasVencidas: number) {
  return marcosDoPasse(marcos, rodadasVencidas).find((m) => !m.liberado) ?? null;
}

export const RODADAS_PREMIO_COMPLETO = 9;

/** Prêmio da temporada: versão completa com 9 rodadas vencidas ou mais; senão, a mínima. */
export const versaoDoPremio = (rodadasVencidas: number): "completa" | "minima" =>
  rodadasVencidas >= RODADAS_PREMIO_COMPLETO ? "completa" : "minima";
