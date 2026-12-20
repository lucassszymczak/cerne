// Floresta em tela cheia: voltar, título, estação e luz, sol (Aparência),
// as 5 luzes para trocar na hora e o cartão "Esta rodada".
import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IconChevronLeft, IconSun } from "@tabler/icons-react";
import type { Jogo } from "../app/dados";
import { useSessao } from "../app/sessao";
import { escolherTema, useAparencia } from "../app/tema";
import { Floresta, descreverFloresta } from "../floresta/Floresta";
import { TEMAS, luzDoTema } from "../floresta/cena";
import { EstaRodada, NOME_ESTACAO } from "./Temporada";
import "./temporada.css";

export default function FlorestaCheia({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const { tema } = useAparencia();
  const navegar = useNavigate();
  const atual = TEMAS.find((t) => t.tema === tema)!;
  const estacao = NOME_ESTACAO[jogo.estacao];
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && navegar("/temporada");
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [navegar]);
  return (
    <main className="floresta-cheia" aria-labelledby="t-floresta">
      <Floresta arvores={jogo.arvores} luz={luzDoTema(tema)} estacao={jogo.estacao}
        descricao={descreverFloresta(jogo.arvores, estacao, atual.nomeLuz)} />
      <div className="fc-topo">
        <div className="fc-linha">
          <Link to="/temporada" className="fc-voltar"><IconChevronLeft size={20} stroke={1.8} aria-hidden="true" /> Temporada</Link>
          <Link to="/aparencia" className="redondo" aria-label="Luz da cena"><IconSun size={20} stroke={1.8} /></Link>
        </div>
        <div className="fc-titulo">
          <h1 id="t-floresta">Floresta</h1>
          <span className="apoio">Temporada {jogo.temporada.numero} · {estacao} · {atual.nomeLuz}</span>
        </div>
        <div className="luzes" role="group" aria-label="Luz da cena">
          {TEMAS.map((t) => (
            <button key={t.tema} type="button" aria-pressed={t.tema === tema} onClick={() => escolherTema(sync, t.tema)}>
              {t.nomeLuz[0].toUpperCase() + t.nomeLuz.slice(1)}
            </button>
          ))}
        </div>
      </div>
      <div className="fc-baixo"><EstaRodada jogo={jogo} cheia /></div>
    </main>
  );
}
