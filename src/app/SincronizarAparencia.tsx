// Tema e "Reduzir animações" escolhidos no outro aparelho chegam por preferencias.
import { useEffect } from "react";
import { aplicarReduzir, aplicarTema, ehTema } from "./tema";
import type { Jogo } from "./dados";

export function SincronizarAparencia({ jogo }: { jogo: Jogo }) {
  const { tema, reduzir_animacoes } = jogo.preferencias;
  useEffect(() => { if (ehTema(tema)) aplicarTema(tema); }, [tema]);
  useEffect(() => { if (typeof reduzir_animacoes === "boolean") aplicarReduzir(reduzir_animacoes); }, [reduzir_animacoes]);
  return null;
}
