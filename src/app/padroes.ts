// Valores da T1 enquanto o primeiro acesso (Etapa 3) não grava a temporada no banco.
import type { Marco, Temporada } from "../jogo";

export const T1_PADRAO: Temporada = { numero: 1, inicio: "2027-01-03", fim: "2027-03-27", semanas_leves: [4, 8] };

export const MARCOS_PADRAO: Marco[] = [
  { semana: 4, rodadas_necessarias: 3 },
  { semana: 8, rodadas_necessarias: 6 },
  { semana: 12, rodadas_necessarias: 9 },
];

export const NOME = "Lucas";
