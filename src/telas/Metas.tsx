// Metas do ano (Etapa 8c, telas 04 e 05): lista por área com o anel, foco da temporada,
// plano de cada meta, Levar ao Claude e o formulário de nova meta.
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { IconArchive, IconChevronLeft, IconMinus, IconPlus, IconTrendingUp } from "@tabler/icons-react";
import { useSessao } from "../app/sessao";
import type { Jogo, MetaApp, RotinaApp } from "../app/dados";
import { arquivarMeta, focoDaTemporada, gravarMeta, LIMITE_FOCO_TEMPORADA, progressoManual } from "../app/acoes";
import {
  AREAS, anelDaArea, diasQueFaltam, ehSono, porcentagemDaMeta, progressoDaMeta, projecaoDaMeta, unidadeDe,
  type Area, type Contagem, type FontesMeta,
} from "../jogo";
import { Anel } from "../ui/Jogo";
import { Interruptor } from "../ui/Foco";
import { useConfirmar } from "../ui/Confirmar";
import { NOME_AREA, numero } from "../ui/textos";
import { LevarAoClaude } from "./Cartoes";
import "./metas.css";

/** Porcentagem inteira para mostrar (para baixo, sem tropeçar em 9,9999…). */
export const pctTexto = (x: number) => Math.floor(x + 1e-9);

const ehDoAno = (m: MetaApp, ano: number) => Number(m.ano) === ano;

export function useMetas(jogo: Jogo) {
  return useMemo(() => {
    const fontes: FontesMeta = {
      registros: jogo.registros.registros, blocos: jogo.blocos as never, dinheiro: jogo.dinheiro,
      projetos: jogo.projetos as never,
    };
    const ano = Number(jogo.hoje.slice(0, 4));
    const metas = jogo.metas.filter((m) => ehDoAno(m, ano));
    const foco = new Set(jogo.metasTemporada.filter((x) => x.temporada_id === jogo.temporadaId).map((x) => x.meta_id));
    const pct = (m: MetaApp) => porcentagemDaMeta(progressoDaMeta(m as never, fontes, jogo.hoje), m.alvo);
    const areas = AREAS.filter((a) => metas.some((m) => m.area === a))
      .map((a) => ({ area: a, anel: anelDaArea(metas as never, a, ano, fontes, jogo.hoje)!, metas: metas.filter((m) => m.area === a) }));
    return { fontes, ano, metas, foco, pct, areas };
  }, [jogo.registros, jogo.blocos, jogo.dinheiro, jogo.projetos, jogo.metas, jogo.metasTemporada, jogo.temporadaId, jogo.hoje]);
}

// ---------- Textos ----------

/** Meta que soma o Sono: guarda minutos, mostra e pede horas. */
export const ehMetaDeSono = (m: Pick<MetaApp, "contagem">, rotina?: Pick<RotinaApp, "nome" | "unidade"> | null) =>
  m.contagem === "rotina_soma" && !!rotina && ehSono(rotina as never);
const horasDaMeta = (min: number) => { const t = Math.max(0, Math.round(min)), h = Math.floor(t / 60), r = t % 60; return `${numero(h)}h${r ? String(r).padStart(2, "0") : ""}`; };

export function formatarValor(m: Pick<MetaApp, "contagem" | "unidade">, v: number, rotina?: RotinaApp) {
  if (ehMetaDeSono(m, rotina)) return horasDaMeta(v);
  const n = Math.round(v * 10) / 10;
  if (m.contagem === "dinheiro") return `R$ ${numero(Math.round(v))}`;
  if (m.contagem === "foco_horas") return `${numero(Math.floor(n))}h`;
  return numero(n);
}

function unidadeDaMeta(m: MetaApp, rotina?: RotinaApp) {
  if (ehMetaDeSono(m, rotina)) return "";
  if (m.contagem === "rotina_soma") return unidadeDe(rotina?.unidade, Number(m.alvo));
  if (m.contagem === "rotina_dias") return "dias";
  if (m.contagem === "projetos") return Number(m.alvo) === 1 ? "projeto" : "projetos";
  if (m.contagem === "manual") return m.unidade ?? "";
  return "";
}

export function comoConta(m: MetaApp, rotina?: RotinaApp) {
  const nome = rotina?.nome ?? "a rotina (apagada)";
  switch (m.contagem) {
    case "rotina_dias": return `conta os dias de ${nome}`;
    case "rotina_soma": return ehMetaDeSono(m, rotina) ? `conta as horas de ${nome}` : `conta ${unidadeDe(rotina?.unidade, 2)} de ${nome}`;
    case "foco_horas": return `conta os blocos de foco de ${NOME_AREA[m.area]}`;
    case "dinheiro": return "conta o Dinheiro";
    case "projetos": return "conta os projetos concluídos ligados a ela";
    default: return "você atualiza";
  }
}

export function linhaDeProgresso(m: MetaApp, prog: number, rotina?: RotinaApp) {
  const un = unidadeDaMeta(m, rotina);
  return `${formatarValor(m, prog, rotina)} de ${formatarValor(m, Number(m.alvo), rotina)}${un ? ` ${un}` : ""}`;
}

export function resumoDaMeta(m: MetaApp, jogo: Jogo, fontes: FontesMeta) {
  const prog = progressoDaMeta(m as never, fontes, jogo.hoje);
  const pct = pctTexto(porcentagemDaMeta(prog, m.alvo));
  const falta = Math.max(0, Number(m.alvo) - prog);
  const rotina = jogo.rotinas.find((r) => r.id === m.rotina_id);
  const ligados = [
    ...(rotina ? [`rotina ${rotina.nome}`] : []),
    ...jogo.projetos.filter((p) => p.meta_id === m.id && p.status !== "arquivado").map((p) => `projeto ${p.nome}`),
  ];
  const proj = projecaoDaMeta(m as never, fontes, jogo.hoje);
  return [
    `Minha meta de ${m.ano}: ${m.titulo} (área ${NOME_AREA[m.area]}).`,
    `Até ${jogo.hoje.slice(8)}/${jogo.hoje.slice(5, 7)}: ${formatarValor(m, prog, rotina)} (${pct}%).`,
    `Faltam ${formatarValor(m, falta, rotina)} em ${diasQueFaltam(m as never, jogo.hoje)} dias.`,
    proj != null ? `Pelo ritmo das últimas 4 semanas, chego a ${formatarValor(m, proj, rotina)}.` : "",
    `Ligados: ${ligados.length ? ligados.join(", ") : "nada ainda"}.`,
    "Me ajude a montar um plano de ação por trimestre.",
  ].filter(Boolean).join(" ");
}

function fraseDaProjecao(m: MetaApp, proj: number, rotina?: RotinaApp) {
  const un = unidadeDaMeta(m, rotina);
  return `Pelo ritmo das últimas semanas, você chega a ${formatarValor(m, proj, rotina)}${un ? ` ${un}` : ""} no ano.`;
}

// ---------- Lista (tela 04) ----------

export function Metas({ jogo }: { jogo: Jogo }) {
  const navegar = useNavigate();
  const { ano, metas, foco, pct, areas } = useMetas(jogo);
  const media = metas.length ? metas.reduce((s, m) => s + pct(m), 0) / metas.length : 0;
  const focoMetas = metas.filter((m) => foco.has(m.id));
  return (
    <main className="conteudo estreito t-metas" aria-labelledby="t-metas">
      <div className="metas-topo">
        <button type="button" className="redondo" aria-label="Voltar" onClick={() => (window.history.length > 1 ? navegar(-1) : navegar("/"))}>
          <IconChevronLeft size={22} stroke={1.8} aria-hidden="true" />
        </button>
        <span className="pilula">{ano}</span>
      </div>
      <div>
        <h1 id="t-metas">Metas de {ano}</h1>
        <span className="apoio">{metas.length === 0 ? "Nenhuma meta ainda." : `${metas.length} ${metas.length === 1 ? "meta" : "metas"} em ${areas.length} ${areas.length === 1 ? "área" : "áreas"} · ${pctTexto(media)}% do caminho`}</span>
      </div>
      {focoMetas.length > 0 && (
        <section className="cartao" aria-labelledby="t-foco-temp">
          <div className="cartao-cab">
            <h2 id="t-foco-temp">Foco da temporada</h2>
            <span className="pilula">{focoMetas.length} de {LIMITE_FOCO_TEMPORADA}</span>
          </div>
          <span className="apoio">As metas que a Temporada {jogo.temporada.numero} vai empurrar.</span>
          {focoMetas.map((m) => (
            <div key={m.id} className="meta-linha">
              <div className="status-linha"><span>{m.titulo}</span><span className="legenda">{pctTexto(pct(m))}%</span></div>
              <Barra pct={pct(m)} rotulo={`${m.titulo}: ${pctTexto(pct(m))}%`} />
            </div>
          ))}
        </section>
      )}
      {metas.length === 0 && (
        <section className="cartao">
          <span className="apoio">Uma meta do ano, numa área da roda. Ela conta sozinha a partir do que você já registra: rotinas, foco, dinheiro ou projetos.</span>
        </section>
      )}
      {areas.map(({ area, anel, metas: lista }) => (
        <section key={area} className="cartao" aria-labelledby={`t-area-${area}`}>
          <div className="area-cab">
            <div className="anel-com-numero" role="img" aria-label={`${NOME_AREA[area]}: ${pctTexto(anel)}% em média`}>
              <Anel valor={anel} total={100} /><span aria-hidden="true">{pctTexto(anel)}%</span>
            </div>
            <div>
              <h2 id={`t-area-${area}`}>{NOME_AREA[area]}</h2>
              <span className="legenda">{lista.length} {lista.length === 1 ? "meta" : "metas"}</span>
            </div>
          </div>
          {lista.map((m) => <CartaoMeta key={m.id} jogo={jogo} m={m} />)}
        </section>
      ))}
      <Link to="/metas/nova" className="botao botao-principal"><IconPlus size={20} stroke={2} aria-hidden="true" />Nova meta</Link>
      <span className="legenda">A porcentagem conta sozinha a partir do que você já registra. "Plano" mostra os projetos e as rotinas ligados à meta.</span>
    </main>
  );
}

function Barra({ pct, rotulo }: { pct: number; rotulo: string }) {
  return <div className="barra-xp fina" role="img" aria-label={rotulo}><div style={{ width: `${pct}%` }} /></div>;
}

function CartaoMeta({ jogo, m }: { jogo: Jogo; m: MetaApp }) {
  const { sync } = useSessao();
  const { fontes, foco } = useMetas(jogo);
  const [plano, setPlano] = useState(false);
  const rotina = jogo.rotinas.find((r) => r.id === m.rotina_id);
  const prog = progressoDaMeta(m as never, fontes, jogo.hoje);
  const pct = porcentagemDaMeta(prog, m.alvo);
  const proj = projecaoDaMeta(m as never, fontes, jogo.hoje);
  const projetos = jogo.projetos.filter((p) => p.meta_id === m.id && p.status !== "arquivado");
  const [manual, setManual] = useState(String(Number(m.progresso_manual) || 0));
  return (
    <div className="interno meta">
      <div className="status-linha">
        <Link to={`/metas/${m.id}`} className="meta-titulo">{m.titulo}<span className="so-leitor">: editar</span></Link>
        <span className="legenda">{pctTexto(pct)}%</span>
      </div>
      <Barra pct={pct} rotulo={`${pctTexto(pct)}% de ${m.titulo}`} />
      <span className="legenda">{linhaDeProgresso(m, prog, rotina)} · {comoConta(m, rotina)}</span>
      {m.contagem === "manual" && sync && (
        <div className="botoes manual">
          <button type="button" className="redondo" aria-label={`Tirar 1 de ${m.titulo}`} disabled={prog <= 0} onClick={() => { void progressoManual(sync, m.id, prog - 1); setManual(String(Math.max(0, prog - 1))); }}><IconMinus size={18} stroke={1.9} aria-hidden="true" /></button>
          <label className="so-leitor" htmlFor={`manual-${m.id}`}>Progresso de {m.titulo}</label>
          <input id={`manual-${m.id}`} className="campo" inputMode="decimal" value={manual} onChange={(e) => setManual(e.target.value)}
            onBlur={() => { const v = Number(manual.replace(",", ".")); if (Number.isFinite(v)) void progressoManual(sync, m.id, v); else setManual(String(prog)); }} />
          <button type="button" className="redondo" aria-label={`Somar 1 em ${m.titulo}`} onClick={() => { void progressoManual(sync, m.id, prog + 1); setManual(String(prog + 1)); }}><IconPlus size={18} stroke={1.9} aria-hidden="true" /></button>
        </div>
      )}
      <div className="botoes">
        {foco.has(m.id) && <span className="pilula ativa">foco da temporada</span>}
        <button type="button" className="pilula" aria-expanded={plano} aria-controls={`plano-${m.id}`} onClick={() => setPlano((x) => !x)}>Plano</button>
      </div>
      {plano && (
        <div id={`plano-${m.id}`} className="plano">
          {proj != null && (
            <div className="leitura-dados">
              <IconTrendingUp size={16} stroke={1.9} aria-hidden="true" />
              <div><span className="legenda">Leitura dos seus dados</span><p>{fraseDaProjecao(m, proj, rotina)}</p></div>
            </div>
          )}
          <span className="rotulo">Ligados a esta meta</span>
          <ul className="lista-simples">
            {rotina && <li><Link to={`/cartoes/${rotina.id}`}>Rotina {rotina.nome}</Link></li>}
            {projetos.map((p) => <li key={p.id}><Link to={`/projetos/${p.id}`}>Projeto {p.nome}</Link><span className="legenda"> · {p.status === "concluido" ? "concluído" : p.status === "fila" ? "na fila" : "ativo"}</span></li>)}
            {!rotina && projetos.length === 0 && <li className="legenda">Nada ligado ainda.</li>}
          </ul>
          <Link to={`/largada?meta=${m.id}`} className="pilula"><IconPlus size={14} stroke={1.9} aria-hidden="true" />Novo projeto para esta meta</Link>
        </div>
      )}
      <LevarAoClaude texto={resumoDaMeta(m, jogo, fontes)} nome={m.titulo} oQue="a meta" />
    </div>
  );
}

// ---------- Nova meta / editar (tela 05) ----------

const CONTAGENS: Array<[Contagem, string, string]> = [
  ["rotina_dias", "Dias feitos de uma rotina", "Ex.: treinar 150 vezes"],
  ["rotina_soma", "Soma de uma rotina", "Ex.: ler 6.000 páginas"],
  ["foco_horas", "Horas de foco", "Ex.: 300 horas no ano"],
  ["dinheiro", "Dinheiro guardado", "Conta os lançamentos do Dinheiro"],
  ["projetos", "Projetos concluídos", "Conta os projetos ligados a ela"],
  ["manual", "Eu atualizo à mão", "Para o que o app não mede"],
];

export function NovaMeta({ jogo }: { jogo: Jogo }) {
  const { id } = useParams();
  const navegar = useNavigate();
  const { sync } = useSessao();
  const confirmar = useConfirmar();
  const { fontes, ano, foco } = useMetas(jogo);
  const existente = id ? jogo.metas.find((m) => m.id === id) : undefined;
  // o Dinheiro abre a Nova meta já com Finanças e Dinheiro (?area=financas&contagem=dinheiro)
  const [params] = useSearchParams();
  const areaPedida = AREAS.find((a) => a === params.get("area"));
  const contagemPedida = (["manual", "rotina_dias", "rotina_soma", "foco_horas", "dinheiro", "projetos"] as const).find((c) => c === params.get("contagem"));
  const [titulo, setTitulo] = useState(existente?.titulo ?? "");
  const [area, setArea] = useState<Area | "">(existente?.area ?? areaPedida ?? "");
  const [contagem, setContagem] = useState<Contagem>(existente?.contagem ?? contagemPedida ?? "rotina_dias");
  const [rotinaId, setRotinaId] = useState(existente?.rotina_id ?? "");
  // meta que soma o Sono: o alvo aparece e se digita em horas (no banco, minutos)
  const sonoNoInicio = !!existente && ehMetaDeSono(existente, (jogo.rotinas as RotinaApp[]).find((r) => r.id === existente.rotina_id));
  const [alvo, setAlvo] = useState(existente ? String(Number(existente.alvo) / (sonoNoInicio ? 60 : 1)).replace(".", ",") : "");
  const [unidade, setUnidade] = useState(existente?.unidade ?? "");
  const [noFoco, setNoFoco] = useState(existente ? foco.has(existente.id) : false);
  const [erro, setErro] = useState<string | null>(null);
  const rotinas = (jogo.rotinas as RotinaApp[]).filter((r) => contagem === "rotina_soma" ? !!r.unidade : true);
  const usaRotina = contagem === "rotina_dias" || contagem === "rotina_soma";
  const rotina = rotinas.find((r) => r.id === rotinaId);
  const focoUsado = foco.size - (existente && foco.has(existente.id) ? 1 : 0);
  const metaSono = ehMetaDeSono({ contagem }, rotina);
  const alvoN = Number(alvo.replace(/\./g, "").replace(",", ".")) * (metaSono ? 60 : 1);
  const falta = [!titulo.trim() && "o título", !area && "a área", usaRotina && !rotina && "a rotina", !(alvoN > 0) && "o alvo"].filter(Boolean);
  const rascunho = { id: existente?.id ?? "novo", ano: existente?.ano ?? ano, area: (area || "corpo") as Area, titulo, contagem, rotina_id: rotinaId || null, alvo: alvoN || 1, unidade, progresso_manual: existente?.progresso_manual ?? 0 } as MetaApp;
  const proj = !falta.length || (usaRotina ? !!rotina : true) ? projecaoDaMeta(rascunho as never, fontes, jogo.hoje) : null;
  const sufixo = metaSono ? "horas" : contagem === "rotina_soma" ? unidadeDe(rotina?.unidade, 2) : contagem === "rotina_dias" ? "vezes" : contagem === "foco_horas" ? "horas" : contagem === "dinheiro" ? "reais" : contagem === "projetos" ? "projetos" : "";
  const salvar = async () => {
    if (!sync || falta.length) return;
    const metaId = await gravarMeta(sync, {
      id: existente?.id, ano: existente?.ano ?? ano, area: area as Area, titulo: titulo.trim(), contagem,
      rotina_id: usaRotina ? rotinaId : null, alvo: alvoN, unidade: contagem === "manual" ? unidade.trim() || null : null,
    });
    if (jogo.temporadaId) {
      const ok = await focoDaTemporada(sync, jogo.metasTemporada, jogo.temporadaId, metaId, noFoco);
      if (!ok) { setErro(`A temporada já tem ${LIMITE_FOCO_TEMPORADA} metas de foco. A meta foi salva sem o foco.`); return; }
    }
    navegar("/metas");
  };
  return (
    <main className="conteudo estreito" aria-labelledby="t-nova-meta">
      <button type="button" className="redondo" aria-label="Voltar" onClick={() => navegar("/metas")}><IconChevronLeft size={22} stroke={1.8} aria-hidden="true" /></button>
      <div>
        <h1 id="t-nova-meta">{existente ? "Editar meta" : "Nova meta"}</h1>
        <span className="apoio">Uma meta do ano, numa área da roda.</span>
      </div>
      <form className="cartao" onSubmit={(e) => { e.preventDefault(); void salvar(); }} aria-labelledby="t-nova-meta">
        <div><label className="rotulo" htmlFor="meta-titulo">Título</label>
          <input id="meta-titulo" className="campo" value={titulo} maxLength={120} placeholder="Treinar 150 vezes" onChange={(e) => setTitulo(e.target.value)} /></div>
        <div className="grupo">
          <span className="rotulo" id="meta-area">Área</span>
          <div className="chips-quebra" role="radiogroup" aria-labelledby="meta-area">
            {AREAS.map((a) => <button key={a} type="button" role="radio" aria-checked={area === a} className={`pilula${area === a ? " ativa" : ""}`} onClick={() => setArea(a)}>{NOME_AREA[a]}</button>)}
          </div>
        </div>
        <fieldset className="contagens">
          <legend className="rotulo">Como ela conta</legend>
          {CONTAGENS.map(([k, nome, ex]) => (
            <label key={k} className="opcao-radio">
              <input type="radio" name="contagem" value={k} checked={contagem === k}
                onChange={() => { setContagem(k); if (k === "rotina_soma" && rotina && !rotina.unidade) setRotinaId(""); }} />
              <span><span>{nome}</span><span className="legenda">{ex}</span></span>
            </label>
          ))}
        </fieldset>
        <div className="dois">
          {usaRotina && (
            <div><label className="rotulo" htmlFor="meta-rotina">Rotina</label>
              <select id="meta-rotina" className="campo" value={rotinaId} onChange={(e) => setRotinaId(e.target.value)}>
                <option value="">Escolha</option>
                {rotinas.map((r) => <option key={r.id} value={r.id}>{r.nome}</option>)}
              </select></div>
          )}
          {contagem === "manual" && (
            <div><label className="rotulo" htmlFor="meta-unidade">Unidade (opcional)</label>
              <input id="meta-unidade" className="campo" value={unidade} maxLength={30} placeholder="aulas" onChange={(e) => setUnidade(e.target.value)} /></div>
          )}
          <div><label className="rotulo" htmlFor="meta-alvo">Alvo no ano{sufixo ? ` (${sufixo})` : ""}</label>
            <input id="meta-alvo" className="campo" inputMode="decimal" value={alvo} placeholder={contagem === "dinheiro" ? "24000" : "150"} onChange={(e) => setAlvo(e.target.value)} /></div>
        </div>
        {jogo.temporadaId && (
          <Interruptor rotulo="Foco da temporada" descricao={`Até ${LIMITE_FOCO_TEMPORADA} metas por temporada. Hoje: ${focoUsado} de ${LIMITE_FOCO_TEMPORADA}.`}
            ligado={noFoco} desabilitado={!noFoco && focoUsado >= LIMITE_FOCO_TEMPORADA} mudar={setNoFoco} />
        )}
      </form>
      {proj != null && (
        <div className="leitura-dados">
          <IconTrendingUp size={16} stroke={1.9} aria-hidden="true" />
          <div><span className="legenda">Leitura dos seus dados</span><p>{fraseDaProjecao(rascunho, proj, rotina)}</p></div>
        </div>
      )}
      {erro && <p role="alert" className="apoio">{erro}</p>}
      {falta.length > 0 && <span className="legenda" role="status">Falta {falta.join(", ").replace(/, ([^,]*)$/, " e $1")}.</span>}
      <button type="button" className="botao botao-principal" disabled={falta.length > 0 || !sync} onClick={() => void salvar()}>{existente ? "Salvar meta" : "Criar meta"}</button>
      {existente && sync && (
        <button type="button" className="botao" onClick={async () => {
          if (await confirmar({ titulo: "Arquivar esta meta?", texto: "Ela sai da lista e do anel da área. Projetos ligados continuam.", acao: "Arquivar" })) {
            if (jogo.temporadaId) await focoDaTemporada(sync, jogo.metasTemporada, jogo.temporadaId, existente.id, false);
            await arquivarMeta(sync, existente.id);
            navegar("/metas");
          }
        }}><IconArchive size={18} stroke={1.8} aria-hidden="true" />Arquivar meta</button>
      )}
    </main>
  );
}
