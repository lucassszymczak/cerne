// O anel do dia no Novo Cerne: mesmos cartões e Top 3 do Hoje do Antigo.
import { useMemo } from "react";
import { anelDoDia, top3 } from "../jogo";
import { useCartoes } from "../telas/Cartoes";
import type { Jogo } from "../app/dados";

export const ehDiaDificil = (jogo: Jogo) => jogo.preferencias.dia_dificil === jogo.hoje;

export function useAnel(jogo: Jogo) {
  const { dados, doHoje } = useCartoes(jogo);
  const dificil = ehDiaDificil(jogo);
  return useMemo(() => anelDoDia(doHoje, dados, top3(jogo.missoes, jogo.hoje), jogo.hoje, dificil),
    [doHoje, dados, jogo.missoes, jogo.hoje, dificil]);
}
