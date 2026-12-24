// Aparência: luz da cena (os 5 temas), estação (só informa) e "Reduzir animações".
import { Link } from "react-router-dom";
import { useModoJogo } from "../app/modoJogo";

import { IconChevronLeft } from "@tabler/icons-react";
import type { Jogo } from "../app/dados";
import { useSessao } from "../app/sessao";
import { escolherReduzir, escolherTema, useAparencia } from "../app/tema";
import { TEMAS, ESTACOES } from "../floresta/cena";
import { estacaoDaRodada, type Estacao } from "../jogo";
import { Interruptor } from "../ui/Foco";
import { Check } from "../ui/Jogo";
import { NOME_ESTACAO } from "./Temporada";
import "./temporada.css";

const DESCRICAO: Record<string, string> = {
  brasa: "Cobre e vinho, sol baixo no campo. Padrão do Cerne.",
  ametista: "Rosa e violeta, céu de madrugada.",
  meianoite: "Azul-marinho, lua e estrelas.",
  petroleo: "Verde-petróleo e névoa nos morros.",
  grafite: "Âmbar sobre céu de chuva.",
};

/** As rodadas de cada estação, pelo tamanho da temporada: "rodadas 1–3". */
function rodadasDaEstacao(e: Estacao, total: number) {
  const r = Array.from({ length: total }, (_, i) => i + 1).filter((x) => estacaoDaRodada(x, total) === e);
  if (!r.length) return "";
  return r.length === 1 ? `rodada ${r[0]}` : `rodadas ${r[0]}–${r[r.length - 1]}`;
}

export const APOIO_APARENCIA = "A luz muda o céu da Floresta e as cores do app. Textos, números e regras do jogo continuam iguais.";
/** Com o jogo desligado, a Floresta fica escondida: a luz muda só as cores. */
export const APOIO_APARENCIA_PLANNER = "A luz muda as cores do app. Textos e números continuam iguais.";
export const useApoioAparencia = () => (useModoJogo() ? APOIO_APARENCIA : APOIO_APARENCIA_PLANNER);

export default function Aparencia({ jogo }: { jogo: Jogo }) {
  const apoio = useApoioAparencia();
  return (
    <main className="conteudo estreito" aria-labelledby="t-aparencia">
      <Link to="/" className="fc-voltar" style={{ textShadow: "none", alignSelf: "flex-start" }}><IconChevronLeft size={20} stroke={1.8} aria-hidden="true" /> Hoje</Link>
      <div>
        <h1 id="t-aparencia">Aparência</h1>
        <span className="apoio">{apoio}</span>
      </div>
      <ConteudoAparencia jogo={jogo} />
    </main>
  );
}

/** As seções da Aparência (também em Ajustes › Aparência). */
export function ConteudoAparencia({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const { tema, reduzir } = useAparencia();
  const atual = TEMAS.find((t) => t.tema === tema)!;
  const base = import.meta.env.BASE_URL;
  const ligado = useModoJogo();
  return (
    <>
      <section className="cartao" aria-labelledby="t-luz">
        <div className="cartao-cab"><h2 id="t-luz">Luz da cena</h2><span className="pilula ativa">em uso: {atual.nomeTema} · {atual.nomeLuz}</span></div>
        <div className="luz-lista" role="radiogroup" aria-labelledby="t-luz">
          {TEMAS.map((t) => (
            <button key={t.tema} type="button" role="radio" aria-checked={t.tema === tema} className="luz-opcao" onClick={() => escolherTema(sync, t.tema)}>
              <img src={`${base}floresta/${jogo.estacao}/cena-${t.luz}.webp`} alt="" loading="lazy" decoding="async" />
              <span className="luz-texto">
                <b>{t.nomeTema} · {t.nomeLuz}</b>
                <span className="apoio">{DESCRICAO[t.tema]}</span>
              </span>
              <span className="luz-marca" aria-hidden="true">{t.tema === tema && <Check tamanho={16} />}</span>
            </button>
          ))}
        </div>
      </section>
      {ligado && <section className="cartao" aria-labelledby="t-estacao">
        <div className="cartao-cab"><h2 id="t-estacao">Estação</h2><span className="legenda">{jogo.rodada ? `rodada ${jogo.rodada} · muda sozinha` : "começa no verão"}</span></div>
        <ul className="estacoes">
          {ESTACOES.map((e) => (
            <li key={e} className={e === jogo.estacao ? "atual" : undefined} aria-current={e === jogo.estacao ? "true" : undefined}>
              <b>{NOME_ESTACAO[e][0].toUpperCase() + NOME_ESTACAO[e].slice(1)}</b>
              <span className="legenda">{rodadasDaEstacao(e, jogo.rodadasTotal)}</span>
            </li>
          ))}
        </ul>
        <span className="apoio">A floresta passa pelas 4 estações dentro de cada temporada, divididas pelas rodadas, e a temporada seguinte recomeça no verão. A araucária ganha pinhas no outono e no inverno.</span>
      </section>}
      <section className="cartao" aria-labelledby="t-mov">
        <h2 id="t-mov">Movimento</h2>
        <Interruptor rotulo="Reduzir animações" descricao="Desliga a troca suave de luz, a chuva, o medidor animado e o confete. Se o aparelho já pede menos movimento, o app obedece sozinho."
          ligado={reduzir} mudar={(v) => escolherReduzir(sync, v)} />
      </section>
    </>
  );
}
