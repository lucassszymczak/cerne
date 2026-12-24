// Etapa 8a: telas do planner que chegam nas próximas partes, e a trava das telas do jogo.
import type { ReactNode } from "react";
import { Topo } from "../app/Casca";
import { FRASE_TELA_DO_JOGO, escolherModoJogo, useModoJogo } from "../app/modoJogo";
import { useSessao } from "../app/sessao";

/** Agenda (8d), Metas do ano (8c), Dinheiro e Revisão do mês (8e). */
export function EmObra({ titulo, parte }: { titulo: string; parte: string }) {
  return (
    <main className="conteudo estreito" aria-labelledby="t-obra">
      <Topo />
      <h1 id="t-obra">{titulo}</h1>
      <section className="cartao"><span className="apoio">Esta tela chega na parte {parte} da Etapa 8.</span></section>
    </main>
  );
}

/** Temporada, Loja, Floresta e baú: com o jogo desligado, só a linha e o botão para ligar. */
export function SoComJogo({ children }: { children: ReactNode }) {
  const ligado = useModoJogo();
  const { sync } = useSessao();
  if (ligado) return <>{children}</>;
  return (
    <main className="conteudo estreito" aria-labelledby="t-desligado">
      <Topo />
      <section className="cartao">
        <h1 id="t-desligado" className="so-leitor">Modo jogo desligado</h1>
        <span>{FRASE_TELA_DO_JOGO}</span>
        <button type="button" className="botao" onClick={() => escolherModoJogo(sync, true)}>Ligar o modo jogo</button>
      </section>
    </main>
  );
}
