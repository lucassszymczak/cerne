// Tema, "Reduzir animações" e modo jogo escolhidos no outro aparelho chegam por preferencias.
import { useEffect } from "react";
import { aplicarReduzir, aplicarTema, ehTema } from "./tema";
import { aplicarModoJogo } from "./modoJogo";
import { aplicarVersoes, ehVersaoAgenda, ehVersaoApp } from "./versao";
import { aplicarFundo } from "./fundo";
import { ehFundo } from "../jogo/fundos";
import type { Jogo } from "./dados";

export function SincronizarAparencia({ jogo }: { jogo: Jogo }) {
  const { tema, reduzir_animacoes, modo_jogo, versao_app, versao_agenda, fundo } = jogo.preferencias;
  useEffect(() => { if (ehVersaoApp(versao_app)) aplicarVersoes({ app: versao_app }); }, [versao_app]);
  useEffect(() => { if (ehVersaoAgenda(versao_agenda)) aplicarVersoes({ agenda: versao_agenda }); }, [versao_agenda]);
  useEffect(() => { if (typeof modo_jogo === "boolean") aplicarModoJogo(modo_jogo); }, [modo_jogo]);
  useEffect(() => { if (ehTema(tema)) aplicarTema(tema); }, [tema]);
  // fundo: undefined = a linha ainda não chegou; null = o do tema
  useEffect(() => { if (fundo !== undefined) aplicarFundo(ehFundo(fundo) ? fundo : null); }, [fundo]);
  useEffect(() => { if (typeof reduzir_animacoes === "boolean") aplicarReduzir(reduzir_animacoes); }, [reduzir_animacoes]);
  return null;
}
