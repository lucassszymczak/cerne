// Ritual de largada: 4 passos. O projeto só nasce ativo com tudo preenchido.
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { IconArrowLeft, IconPlus, IconX } from "@tabler/icons-react";
import { useSessao } from "../app/sessao";
import { largar, vagasLivres, type Largada as DadosLargada } from "../app/acoes";
import type { Jogo } from "../app/dados";
import { AREAS, type Area } from "../jogo";
import { NOME_AREA } from "../ui/textos";

const TITULOS = ["Objetivo", "Data de fim e entrega mínima", "Fases", "Primeira ação"];

export function Largada({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const navegar = useNavigate();
  const [params] = useSearchParams();
  const ideia = jogo.projetos.find((p) => p.id === params.get("ideia") && p.status === "fila");
  const [passo, setPasso] = useState(0);
  const [d, setD] = useState<DadosLargada>(() => ({
    nome: ideia?.nome ?? "", area: (ideia?.area ?? "") as Area, objetivo: ideia?.objetivo ?? "",
    dataFim: "", entregaMinima: "", fases: ["", ""], primeiraAcao: "",
    metaId: jogo.metas.some((m) => m.id === params.get("meta")) ? params.get("meta") : null,
  }));
  const metasDoAno = jogo.metas.filter((m) => m.ano === Number(jogo.hoje.slice(0, 4)));
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const vagas = vagasLivres(jogo.projetos);
  const muda = (p: Partial<DadosLargada>) => setD((x) => ({ ...x, ...p }));

  const voltar = <div className="topo" style={{ display: "flex" }}>
    <Link to={ideia ? "/missoes?ver=fila" : "/missoes?ver=projetos"} className="botao" style={{ paddingLeft: 14 }}>
      <IconArrowLeft size={20} stroke={1.8} aria-hidden="true" /> {ideia ? "Fila de ideias" : "Projetos"}
    </Link>
  </div>;

  if (vagas === 0) {
    return (
      <main className="conteudo estreito">
        {voltar}
        <section className="cartao" aria-labelledby="t-semvaga">
          <h1 id="t-semvaga" style={{ fontSize: 24, lineHeight: "30px" }}>As 3 vagas estão ocupadas</h1>
          <span className="apoio">Conclua ou arquive um projeto para abrir a vaga. A ideia pode esperar na fila de ideias.</span>
          <Link to="/missoes?ver=fila" className="botao botao-principal">Guardar na fila de ideias</Link>
        </section>
      </main>
    );
  }

  const fasesValidas = d.fases.map((f) => f.trim()).filter(Boolean);
  const pronto = [
    d.nome.trim() && d.area && d.objetivo.trim(),
    d.dataFim && d.dataFim >= jogo.hoje && d.entregaMinima.trim(),
    fasesValidas.length >= 2 && fasesValidas.length <= 6,
    d.primeiraAcao.trim(),
  ].map(Boolean);
  const faltas = [
    [!d.nome.trim() && "o nome", !d.area && "a área", !d.objetivo.trim() && "o objetivo"],
    [!d.dataFim ? "a data de fim" : d.dataFim < jogo.hoje && "uma data de hoje em diante", !d.entregaMinima.trim() && "a entrega mínima"],
    [fasesValidas.length < 2 && "pelo menos 2 fases"],
    [!d.primeiraAcao.trim() && "a primeira ação"],
  ][passo].filter(Boolean) as string[];

  const concluir = async () => {
    if (!sync || !pronto.every(Boolean)) return;
    setEnviando(true);
    setErro(null);
    try {
      const id = await largar(sync, { ...d, fases: fasesValidas }, jogo.hoje, ideia?.id);
      navegar(`/projetos/${id}`, { replace: true });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu para iniciar o projeto.");
      setEnviando(false);
    }
  };

  return (
    <main className="conteudo estreito" aria-labelledby="t-largada">
      {voltar}
      <section className="cartao">
        <div className="cartao-cab">
          <h1 id="t-largada" style={{ fontSize: 24, lineHeight: "30px" }}>Ritual de largada</h1>
          <span className="pilula">passo {passo + 1} de 4</span>
        </div>
        <div className="passos" aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} className={i <= passo ? "feito" : undefined} />)}</div>
        <h2>{passo + 1}. {TITULOS[passo]}</h2>

        {passo === 0 && <>
          <div><label className="rotulo" htmlFor="l-nome">Nome do projeto</label>
            <input id="l-nome" className="campo" value={d.nome} onChange={(e) => muda({ nome: e.target.value })} maxLength={80} autoFocus /></div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span className="rotulo" id="l-area">Área (obrigatória)</span>
            <div className="chips-quebra" role="radiogroup" aria-labelledby="l-area">
              {AREAS.map((a) => (
                <button key={a} type="button" role="radio" aria-checked={d.area === a} className={`pilula${d.area === a ? " ativa" : ""}`} onClick={() => muda({ area: a })}>{NOME_AREA[a]}</button>
              ))}
            </div>
          </div>
          <div><label className="rotulo" htmlFor="l-obj">Objetivo: o que muda quando terminar</label>
            <textarea id="l-obj" className="campo campo-area" value={d.objetivo} onChange={(e) => muda({ objetivo: e.target.value })} maxLength={300} /></div>
          {metasDoAno.length > 0 && (
            <div><label className="rotulo" htmlFor="l-meta">Meta do ano (opcional)</label>
              <select id="l-meta" className="campo" value={d.metaId ?? ""} onChange={(e) => muda({ metaId: e.target.value || null })}>
                <option value="">Sem meta</option>
                {metasDoAno.map((m) => <option key={m.id} value={m.id}>{m.titulo}</option>)}
              </select></div>
          )}
        </>}

        {passo === 1 && <>
          <div><label className="rotulo" htmlFor="l-fim">Data de fim</label>
            <input id="l-fim" type="date" className="campo" value={d.dataFim} min={jogo.hoje} onChange={(e) => muda({ dataFim: e.target.value })} /></div>
          <div><label className="rotulo" htmlFor="l-entrega">Entrega mínima: o menor resultado que já vale</label>
            <input id="l-entrega" className="campo" value={d.entregaMinima} onChange={(e) => muda({ entregaMinima: e.target.value })} maxLength={160} /></div>
        </>}

        {passo === 2 && <>
          <span className="apoio">De 2 a 6 fases, na ordem. Cada fase concluída vale +10 XP.</span>
          {d.fases.map((f, i) => (
            <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
              <div style={{ flex: 1 }}>
                <label className="rotulo" htmlFor={`l-fase-${i}`}>Fase {i + 1}</label>
                <input id={`l-fase-${i}`} className="campo" value={f} maxLength={80}
                  onChange={(e) => muda({ fases: d.fases.map((x, j) => (j === i ? e.target.value : x)) })} />
              </div>
              {d.fases.length > 2 && (
                <button type="button" className="redondo" style={{ marginBottom: 2 }} aria-label={`Tirar a fase ${i + 1}`}
                  onClick={() => muda({ fases: d.fases.filter((_, j) => j !== i) })}><IconX size={18} stroke={1.8} /></button>
              )}
            </div>
          ))}
          {d.fases.length < 6 && (
            <button type="button" className="botao tracejado" onClick={() => muda({ fases: [...d.fases, ""] })}>
              <IconPlus size={18} stroke={1.8} aria-hidden="true" /> Mais uma fase
            </button>
          )}
        </>}

        {passo === 3 && <>
          <div><label className="rotulo" htmlFor="l-acao">Primeira ação de até 2 minutos</label>
            <input id="l-acao" className="campo" value={d.primeiraAcao} onChange={(e) => muda({ primeiraAcao: e.target.value })} maxLength={120} autoFocus /></div>
          <span className="apoio">Ela vira missão de hoje, já ligada ao projeto.</span>
        </>}

        {passo < 3 && <span className="legenda">Depois: {TITULOS.slice(passo + 1).map((t, i) => `${passo + i + 2}. ${t.toLowerCase()}`).join(" · ")}.</span>}
        {faltas.length > 0 && <span className="legenda" role="status">Falta {faltas.join(", ")}.</span>}
        {erro && <div className="erro" role="alert">{erro}</div>}

        <div className="botoes">
          {passo > 0 && <button type="button" className="botao" onClick={() => setPasso(passo - 1)}>Voltar</button>}
          {passo < 3
            ? <button type="button" className="botao botao-principal crescer" disabled={!pronto[passo]} onClick={() => setPasso(passo + 1)}>Próximo</button>
            : <button type="button" className="botao botao-principal crescer" disabled={!pronto.every(Boolean) || enviando} onClick={concluir}>Iniciar projeto</button>}
        </div>
      </section>
    </main>
  );
}
