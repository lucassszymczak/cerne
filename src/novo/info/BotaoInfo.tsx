// Botão de informação: abre uma folha curta que diz o que é, quanto vale e como a área sobe de nível.
// Os textos saem de src/jogo/explica.ts. A folha vai para a raiz do Novo, fora do vidro do cartão.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { IconInfoCircle, IconX } from "@tabler/icons-react";
import { explica, type Info, type RotinaInfo, type TemaInfo } from "../../jogo";
import { useModoJogo } from "../../app/modoJogo";
import type { Jogo, RotinaApp } from "../../app/dados";
import { NOME_AREA } from "../../ui/textos";
import { nomesDaLista } from "../../ui/ListaDoDia";
import { COR_AREA } from "../areas";

type Alvo = { tema: TemaInfo; rotina?: RotinaApp; rotinas?: RotinaApp[] };

export function useInfo(jogo: Jogo, alvo: Alvo): Info {
  const ligado = useModoJogo();
  return explica(alvo.tema, {
    ligado, nomeDaArea: (a) => NOME_AREA[a], xpPorArea: jogo.xpTemporada.porArea,
    rotina: alvo.rotina as RotinaInfo | undefined, rotinas: alvo.rotinas as RotinaInfo[] | undefined,
    combo: (r) => jogo.combos.find((c) => c.id === r.combo_id)?.nome,
  });
}

/** O "i" ao lado do título de um cartão. */
export function BotaoInfo({ jogo, nome, grande = false, ...alvo }: { jogo: Jogo; nome: string; grande?: boolean } & Alvo) {
  const [aberta, setAberta] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  const fechar = () => { setAberta(false); botao.current?.focus(); };
  return (
    <>
      <button ref={botao} type="button" className={grande ? "n-b n-q" : "n-i"} aria-label={`Como funciona: ${nome}`} aria-haspopup="dialog" onClick={() => setAberta(true)}>
        <IconInfoCircle size={20} stroke={1.8} aria-hidden="true" />
      </button>
      {aberta && <FolhaInfo jogo={jogo} alvo={alvo} fechar={fechar} />}
    </>
  );
}

export function FolhaInfo({ jogo, alvo, fechar }: { jogo: Jogo; alvo: Alvo; fechar: () => void }) {
  const info = useInfo(jogo, alvo);
  const ligado = useModoJogo();
  const titulo = useRef<HTMLHeadingElement>(null);
  const sair = useRef(fechar);
  sair.current = fechar;
  useEffect(() => {
    titulo.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && sair.current();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const { feitos, abertos } = nomesDaLista(jogo, jogo.hoje);
  return createPortal(
    <div className="n-veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <section className="n-folha n-info" role="dialog" aria-modal="true" aria-labelledby="n-t-info">
        <div className="n-cab">
          <h2 id="n-t-info" ref={titulo} tabIndex={-1}>{info.titulo}</h2>
          <button type="button" className="n-b n-q" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} aria-hidden="true" /></button>
        </div>
        {alvo.tema === "dia" && ligado && (
          <ul className="n-info-lista" aria-label="Sua lista de hoje">
            {feitos.map((n) => <li key={n} className="ok"><span>{n}</span><small>feito</small></li>)}
            {abertos.map((n) => <li key={n}><span>{n}</span><small>a fazer</small></li>)}
          </ul>
        )}
        <dl>{info.linhas.map((l) => <div key={l.t}><dt>{l.t}</dt><dd>{l.x}</dd></div>)}</dl>
        {info.itens && info.itens.length > 0 && <ul className="n-info-lista">{info.itens.map((i) => <li key={i.t}><span>{i.t}</span><small>{i.x}</small></li>)}</ul>}
        {info.niveis && (
          <ul className="n-info-niveis" aria-label="Nível de cada área">
            {info.niveis.map((n) => (
              <li key={n.area}>
                <span><b>{NOME_AREA[n.area]}</b> nível {n.nivel}</span>
                <small>{n.faltam === 1 ? "falta" : "faltam"} {n.faltam} XP</small>
                <span className="n-tubo" aria-hidden="true"><i style={{ width: `${Math.round(n.parte * 100)}%`, background: COR_AREA[n.area] } as CSSProperties} /></span>
              </li>
            ))}
          </ul>
        )}
        {ligado && (
          <div className="n-info-links">
            {(alvo.tema === "dia" || alvo.tema === "rotina" || alvo.tema === "habitos") && <Link to="/ajustes/rotinas" className="n-b" onClick={fechar}>Mudar a minha lista</Link>}
            <Link to="/ajustes/regras" className="n-b" onClick={fechar}>Ver todas as regras</Link>
          </div>
        )}
      </section>
    </div>,
    document.querySelector(".novo") ?? document.body,
  );
}

/** O "i" do alto de cada tela, ao lado do "…". */
const DA_TELA: Array<[RegExp, TemaInfo, string]> = [
  [/^\/$/, "dia", "vencer o dia"], [/^\/agenda/, "agenda", "Agenda"], [/^\/vida/, "vida", "Vida"], [/^\/(ano|metas)/, "metas", "Metas do ano"],
  [/^\/(temporada|floresta)/, "temporada", "Temporada e níveis"], [/^\/loja/, "loja", "Loja"], [/^\/foco/, "foco", "Foco"],
  [/^\/(missoes|projetos|largada)/, "missoes", "Missões e projetos"], [/^\/biblioteca/, "biblioteca", "Biblioteca"],
  [/^\/(diario|ritual\/fechamento)/, "diario", "Diário"], [/^\/ritual\/abertura/, "top3", "Top 3"], [/^\/ritual\/rodada/, "rodada", "Rodada"], [/^\/dinheiro/, "dinheiro", "Dinheiro"],
];
export function InfoDaTela({ jogo, caminho }: { jogo: Jogo; caminho: string }) {
  const r = DA_TELA.find(([re]) => re.test(caminho));
  return r ? <BotaoInfo key={caminho} jogo={jogo} tema={r[1]} nome={r[2]} grande /> : null;
}
