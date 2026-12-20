// Primeiro acesso: 4 passos já preenchidos com a lista do Lucas; ele só confere.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSessao } from "../app/sessao";
import { gravarListaInicial, listaInicial, type ListaInicial, type RotinaInicial } from "../app/listaInicial";
import { Marca } from "../ui/Marca";
import { NOME_AREA, dataCurta } from "../ui/textos";
import { T1_PADRAO } from "../app/padroes";

const TITULOS = ["Rotina mínima", "Combos", "Loja", "Marcos e prêmio"];

export function PrimeiroAcesso() {
  const { sync } = useSessao();
  const navegar = useNavigate();
  const [l, setL] = useState<ListaInicial>(listaInicial);
  const [passo, setPasso] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const rot = (chave: string, p: Partial<RotinaInicial>) => setL((x) => ({ ...x, rotinas: x.rotinas.map((r) => (r.chave === chave ? { ...r, ...p } : r)) }));
  const minimas = l.rotinas.filter((r) => r.conta_para_o_dia);
  const noite = l.rotinas.filter((r) => r.combo === "noite");
  const valido = l.rotinas.every((r) => r.nome.trim() && r.versao_completa.trim() && r.versao_minima.trim()
      && (!r.unidade || ((r.quantidade_minima ?? 0) > 0 && (r.quantidade_completa ?? 0) >= (r.quantidade_minima ?? 0))))
    && l.loja.every((i) => i.nome.trim() && i.preco > 0)
    && l.marcos.every((m) => m.recompensa.trim());
  const comecar = async () => {
    if (!sync || !valido) return;
    setEnviando(true);
    await gravarListaInicial(sync, l);
    navegar("/", { replace: true });
  };

  const campoRotina = (r: RotinaInicial) => (
    <div key={r.chave} className="interno">
      <div><label className="rotulo" htmlFor={`pa-n-${r.chave}`}>Nome · {NOME_AREA[r.area]}</label>
        <input id={`pa-n-${r.chave}`} className="campo" value={r.nome} maxLength={60} onChange={(e) => rot(r.chave, { nome: e.target.value })} /></div>
      <div><label className="rotulo" htmlFor={`pa-c-${r.chave}`}>Versão completa</label>
        <input id={`pa-c-${r.chave}`} className="campo" value={r.versao_completa} maxLength={80} onChange={(e) => rot(r.chave, { versao_completa: e.target.value })} /></div>
      <div><label className="rotulo" htmlFor={`pa-m-${r.chave}`}>Versão mínima</label>
        <input id={`pa-m-${r.chave}`} className="campo" value={r.versao_minima} maxLength={80} onChange={(e) => rot(r.chave, { versao_minima: e.target.value })} /></div>
      {r.unidade && (
        <div className="dois">
          <div><label className="rotulo" htmlFor={`pa-qc-${r.chave}`}>Completa ({r.unidade === "paginas" ? "páginas" : "min"})</label>
            <input id={`pa-qc-${r.chave}`} className="campo" type="number" inputMode="numeric" min={1} value={r.quantidade_completa ?? ""}
              onChange={(e) => rot(r.chave, { quantidade_completa: Number(e.target.value) || null })} /></div>
          <div><label className="rotulo" htmlFor={`pa-qm-${r.chave}`}>Mínima ({r.unidade === "paginas" ? "páginas" : "min"})</label>
            <input id={`pa-qm-${r.chave}`} className="campo" type="number" inputMode="numeric" min={1} value={r.quantidade_minima ?? ""}
              onChange={(e) => rot(r.chave, { quantidade_minima: Number(e.target.value) || null })} /></div>
        </div>
      )}
    </div>
  );

  return (
    <main className="conteudo estreito" aria-labelledby="t-pa">
      <div className="topo-marca" style={{ display: "flex" }}><span className="selo"><Marca tamanho={26} /></span><div><b>Cerne</b><span className="legenda">Primeiro acesso</span></div></div>
      <div className="saudacao">
        <h1 id="t-pa">Vamos conferir sua lista</h1>
        <span className="linha">Tudo já vem preenchido. Confira e ajuste o que quiser.</span>
      </div>
      <div className="passos" aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} className={i <= passo ? "feito" : undefined} />)}</div>
      <section className="cartao" aria-labelledby="t-passo">
        <div className="cartao-cab"><h2 id="t-passo">{passo + 1}. {TITULOS[passo]}</h2><span className="pilula">passo {passo + 1} de 4</span></div>
        {passo === 0 && <>
          <span className="apoio">Estas 3 rotinas contam para o dia vencido. A versão mínima já conta.</span>
          {minimas.map(campoRotina)}
        </>}
        {passo === 1 && <>
          <div className="interno">
            <b style={{ fontWeight: 500 }}>Combo da manhã</b>
            <span className="apoio">{l.rotinas.filter((r) => r.combo === "manha").sort((a, b) => a.ordem_no_combo - b.ordem_no_combo).map((r) => r.nome).join(" → ")}</span>
            <span className="legenda">As 3 feitas no dia valem 50% a mais de XP.</span>
          </div>
          <b style={{ fontWeight: 500 }}>Combo da noite</b>
          <span className="apoio">Não contam para o dia vencido. Dão constância.</span>
          {noite.map(campoRotina)}
        </>}
        {passo === 2 && <>
          <span className="apoio">Você troca o ouro por estas recompensas.</span>
          {l.loja.map((i, k) => (
            <div key={i.chave} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 110px", gap: 8 }}>
              <div><label className="rotulo" htmlFor={`pa-l-${i.chave}`}>Item {k + 1}</label>
                <input id={`pa-l-${i.chave}`} className="campo" value={i.nome} maxLength={60}
                  onChange={(e) => setL((x) => ({ ...x, loja: x.loja.map((y) => (y.chave === i.chave ? { ...y, nome: e.target.value } : y)) }))} /></div>
              <div><label className="rotulo" htmlFor={`pa-p-${i.chave}`}>Ouro</label>
                <input id={`pa-p-${i.chave}`} className="campo" type="number" inputMode="numeric" min={1} value={i.preco || ""}
                  onChange={(e) => setL((x) => ({ ...x, loja: x.loja.map((y) => (y.chave === i.chave ? { ...y, preco: Number(e.target.value) || 0 } : y)) }))} /></div>
            </div>
          ))}
        </>}
        {passo === 3 && <>
          <span className="apoio">Temporada 1: de {dataCurta(T1_PADRAO.inicio)} a {dataCurta(T1_PADRAO.fim)}, com as semanas leves 4 (24 a 30/01) e 8 (21 a 27/02). Até lá, é pré-temporada.</span>
          {l.marcos.map((m) => (
            <div key={m.semana} className="interno">
              <b style={{ fontWeight: 500 }}>Semana {m.semana} · com {m.rodadas_necessarias} rodadas vencidas</b>
              <div><label className="rotulo" htmlFor={`pa-mc-${m.semana}`}>{m.semana === 12 ? "Prêmio da temporada · versão completa" : "Recompensa"}</label>
                <input id={`pa-mc-${m.semana}`} className="campo" value={m.recompensa} maxLength={120}
                  onChange={(e) => setL((x) => ({ ...x, marcos: x.marcos.map((y) => (y.semana === m.semana ? { ...y, recompensa: e.target.value } : y)) }))} /></div>
              {m.semana === 12 && <div><label className="rotulo" htmlFor="pa-mm-12">Versão mínima (menos de 9 rodadas)</label>
                <input id="pa-mm-12" className="campo" value={m.recompensa_minima ?? ""} maxLength={120}
                  onChange={(e) => setL((x) => ({ ...x, marcos: x.marcos.map((y) => (y.semana === 12 ? { ...y, recompensa_minima: e.target.value } : y)) }))} /></div>}
            </div>
          ))}
        </>}
      </section>
      <div className="botoes">
        {passo > 0 && <button type="button" className="botao" onClick={() => setPasso(passo - 1)}>Voltar</button>}
        {passo < 3
          ? <button type="button" className="botao botao-principal crescer" onClick={() => setPasso(passo + 1)}>Próximo</button>
          : <button type="button" className="botao botao-principal crescer" disabled={!valido || enviando} onClick={comecar}>Começar</button>}
      </div>
      {!valido && passo === 3 && <span className="legenda" role="status">Confira os campos vazios antes de começar.</span>}
    </main>
  );
}
