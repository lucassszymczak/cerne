// Tema, "Reduzir animações" e modo jogo escolhidos no outro aparelho chegam por preferencias.
import { useEffect } from "react";
import { aplicarReduzir, aplicarTema, ehTema } from "./tema";
import { aplicarModoJogo } from "./modoJogo";
import type { Jogo } from "./dados";

export function SincronizarAparencia({ jogo }: { jogo: Jogo }) {
  const { tema, reduzir_animacoes, modo_jogo } = jogo.preferencias;
  useEffect(() => { if (typeof modo_jogo === "boolean") aplicarModoJogo(modo_jogo); }, [modo_jogo]);
  useEffect(() => { if (ehTema(tema)) aplicarTema(tema); }, [tema]);
  useEffect(() => { if (typeof reduzir_animacoes === "boolean") aplicarReduzir(reduzir_animacoes); }, [reduzir_animacoes]);
  return null;
}
