// Aparência: luz da cena (os 5 temas), estação (só informa) e "Reduzir animações".
import { Link } from "react-router-dom";
import { IconChevronLeft } from "@tabler/icons-react";
import type { Jogo } from "../app/dados";
import { useSessao } from "../app/sessao";
import { escolherReduzir, escolherTema, useAparencia } from "../app/tema";
import { TEMAS, ESTACOES } from "../floresta/cena";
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

const RODADAS = { verao: "rodadas 1–3", outono: "rodadas 4–6", inverno: "rodadas 7–9", primavera: "rodadas 10–12" } as const;

export default function Aparencia({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const { tema, reduzir } = useAparencia();
  const atual = TEMAS.find((t) => t.tema === tema)!;
  const base = import.meta.env.BASE_URL;
  return (
    <main className="conteudo estreito" aria-labelledby="t-aparencia">
      <Link to="/" className="fc-voltar" style={{ textShadow: "none", alignSelf: "flex-start" }}><IconChevronLeft size={20} stroke={1.8} aria-hidden="true" /> Hoje</Link>
      <div>
        <h1 id="t-aparencia">Aparência</h1>
        <span className="apoio">A luz muda o céu da Floresta e as cores do app. Textos, números e regras do jogo continuam iguais.</span>
      </div>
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
      <section className="cartao" aria-labelledby="t-estacao">
        <div className="cartao-cab"><h2 id="t-estacao">Estação</h2><span className="legenda">{jogo.rodada ? `rodada ${jogo.rodada} · muda sozinha` : "começa no verão"}</span></div>
        <ul className="estacoes">
          {ESTACOES.map((e) => (
            <li key={e} className={e === jogo.estacao ? "atual" : undefined} aria-current={e === jogo.estacao ? "true" : undefined}>
              <b>{NOME_ESTACAO[e][0].toUpperCase() + NOME_ESTACAO[e].slice(1)}</b>
              <span className="legenda">{RODADAS[e]}</span>
            </li>
          ))}
        </ul>
        <span className="apoio">A floresta passa pelas 4 estações dentro de cada temporada, 3 rodadas em cada, e a temporada seguinte recomeça no verão. A araucária ganha pinhas no outono e no inverno.</span>
      </section>
      <section className="cartao" aria-labelledby="t-mov">
        <h2 id="t-mov">Movimento</h2>
        <Interruptor rotulo="Reduzir animações" descricao="Desliga a troca suave de luz, a chuva, o medidor animado e o confete. Se o aparelho já pede menos movimento, o app obedece sozinho."
          ligado={reduzir} mudar={(v) => escolherReduzir(sync, v)} />
      </section>
    </main>
  );
}
