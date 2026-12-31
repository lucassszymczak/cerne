// Novo Cerne, Etapa 3: Meu 2027. Só mostra, no visual novo, o que já existe: metas do ano
// (com o ritmo), consistência do mês, dinheiro e revisão do mês.
import { useMemo } from "react";
import { Link } from "react-router-dom";
import type { Jogo, MetaApp } from "../../app/dados";
import {
  consistenciaDoMes, diasNoAno, dinheiroMesAMes, janelaDaRevisao, noRitmo, planoDinheiro, progressoDaMeta, riscoDoAno, tituloDoAno,
} from "../../jogo";
import { useCartoes } from "../../telas/Cartoes";
import { linhaDeProgresso, pctTexto, useMetas } from "../../telas/Metas";
import { PERGUNTAS } from "../../telas/Revisao";
import { reais } from "../../telas/numeros";
import { nomeDoMes } from "../../ui/textos";
import { COR_AREA, ICONE_AREA } from "../areas";

const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const ddmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

/** As metas do ano (sem as arquivadas), com a %, e o título da tela. */
export function useMetasDoAno(jogo: Jogo) {
  const { metas, pct, fontes } = useMetas(jogo);
  return useMemo(() => {
    const lista = metas.filter((m) => !m.arquivada).sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)).map((m) => ({ meta: m, pct: pct(m), prog: progressoDaMeta(m as never, fontes, jogo.hoje) }));
    return { lista, titulo: tituloDoAno(lista.map((x) => x.pct), jogo.hoje) };
  }, [metas, pct, fontes, jogo.hoje]);
}

/** Quantos dias faltam no ano, sem contar hoje. */
function diasQueFaltam(hoje: string) {
  const dia = (Date.UTC(+hoje.slice(0, 4), +hoje.slice(5, 7) - 1, +hoje.slice(8, 10)) - Date.UTC(+hoje.slice(0, 4), 0, 1)) / 864e5 + 1;
  return diasNoAno(hoje) - dia;
}

export default function Ano({ jogo }: { jogo: Jogo }) {
  const faltam = diasQueFaltam(jogo.hoje), ano = jogo.hoje.slice(0, 4);
  const { titulo } = useMetasDoAno(jogo);
  return (
    <main className="n-clara n-2027" aria-label="Meu ano">
      <header className="n-solto">
        <p className="n-solto-num"><b className="n-ano-dias">{faltam}</b><span>{faltam === 1 ? "dia" : "dias"} em {ano}</span></p>
        <h1>{titulo}</h1>
      </header>
      <MetasDoAno jogo={jogo} />
      <Consistencia jogo={jogo} />
      <DinheiroDoAno jogo={jogo} />
      <RevisaoDoMes jogo={jogo} />
    </main>
  );
}

function MetasDoAno({ jogo }: { jogo: Jogo }) {
  const { lista } = useMetasDoAno(jogo);
  const risco = riscoDoAno(jogo.hoje);
  return (
    <section className="n-v n-metas" aria-labelledby="n-t-metas">
      <div className="n-cab"><h2 id="n-t-metas">Metas do ano</h2><span>{lista.length ? "risco branco: onde o ano está" : ""}</span></div>
      {lista.length === 0 ? (
        <p className="n-ano-vazio">Nenhuma meta para {jogo.hoje.slice(0, 4)} ainda. <Link to="/metas/nova" className="n-link">Criar meta</Link></p>
      ) : (
        <ul>
          {lista.map(({ meta, pct, prog }) => <LinhaMeta key={meta.id} meta={meta} pct={pct} risco={risco} linha={linhaDeProgresso(meta, prog, jogo.rotinas.find((r) => r.id === meta.rotina_id) as never)} ritmo={noRitmo(pct, jogo.hoje)} />)}
        </ul>
      )}
    </section>
  );
}

function LinhaMeta({ meta, pct, risco, linha, ritmo }: { meta: MetaApp; pct: number; risco: number; linha: string; ritmo: boolean }) {
  const Icone = ICONE_AREA[meta.area];
  return (
    <li>
      <Link to={`/metas/${meta.id}`} className="n-meta">
        <span className="n-area-ico" style={{ background: COR_AREA[meta.area] }}><Icone size={20} stroke={1.8} aria-hidden="true" /></span>
        <span className="n-meta-txt"><b>{meta.titulo}</b><small>{linha} · {ritmo ? "no ritmo" : "um pouco atrás"}</small></span>
        <span className="n-meta-pct">{pctTexto(pct)}%</span>
        <span className="n-meta-barra" aria-hidden="true">
          <i style={{ width: `${pct > 0 ? Math.max(pct, 1.5) : 0}%`, background: COR_AREA[meta.area] }} />
          <em style={{ left: `${risco}%` }} />
        </span>
      </Link>
    </li>
  );
}

function Consistencia({ jogo }: { jogo: Jogo }) {
  const { dados, doHoje } = useCartoes(jogo);
  const mes = jogo.hoje.slice(0, 7);
  const cons = useMemo(() => consistenciaDoMes(doHoje, dados, mes, jogo.hoje), [doHoje, dados, mes, jogo.hoje]);
  return (
    <section className="n-v n-cons" aria-labelledby="n-t-cons">
      <div className="n-cab"><h2 id="n-t-cons">Consistência de {nomeDoMes(jogo.hoje)}</h2><span>cheio: feito · metade: mínima</span></div>
      {cons.linhas.length === 0 ? <p className="n-ano-vazio">Escolha os cartões do seu dia para ver a consistência.</p> : (
        <ul>
          {cons.linhas.map((l) => (
            <li key={l.cartao.id} aria-label={`${l.cartao.nome}: ${l.pct != null ? `${pctTexto(l.pct)}%, ${l.feitos} de ${l.contados} dias` : "sem dias contados"}`}>
              <span className="n-cons-nome">{l.cartao.nome}</span>
              <span className="n-cons-dias" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${l.celulas.length}, minmax(0, 1fr))` }}>
                {l.celulas.map((c) => <i key={c.dia} className={`n-c-${c.estado}`} />)}
              </span>
              <span className="n-cons-pct">{l.pct != null ? `${pctTexto(l.pct)}%` : "—"}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DinheiroDoAno({ jogo }: { jogo: Jogo }) {
  const ano = Number(jogo.hoje.slice(0, 4));
  const meta = jogo.metas.filter((m) => !m.arquivada && Number(m.ano) === ano && m.contagem === "dinheiro").sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))[0];
  const alvo = Number(meta?.alvo ?? 0);
  const plano = useMemo(() => planoDinheiro(alvo, jogo.dinheiro, jogo.hoje), [alvo, jogo.dinheiro, jogo.hoje]);
  const mesAMes = useMemo(() => dinheiroMesAMes(jogo.dinheiro, ano), [jogo.dinheiro, ano]);
  const maior = Math.max(1, ...mesAMes.map((v) => v ?? 0));
  if (!meta) return (
    <section className="n-v n-din" aria-labelledby="n-t-din">
      <div className="n-cab"><h2 id="n-t-din">Dinheiro</h2></div>
      <p className="n-ano-vazio">Sem meta de guardar em {ano}. <Link to="/dinheiro" className="n-link">Abrir Dinheiro</Link></p>
    </section>
  );
  return (
    <section className="n-v n-din" aria-labelledby="n-t-din">
      <Link to="/dinheiro" className="n-din-link" aria-label={`Dinheiro: ${reais(plano.guardado)} guardados de ${reais(alvo)}. Abrir Dinheiro`} />
      <div className="n-cab"><h2 id="n-t-din">Dinheiro</h2><span>meta {reais(alvo)}</span></div>
      <p className="n-din-val">{reais(plano.guardado)} guardados</p>
      <p className="n-din-plano">{plano.faltam === 0 ? "Meta do ano batida." : plano.porMes != null && plano.meses > 0
        ? `Para bater a meta: ${reais(plano.porMes)} por mês nos ${plano.meses} ${plano.meses === 1 ? "mês que falta" : "meses que faltam"}.` : `Faltaram ${reais(plano.faltam)}.`}</p>
      <div className="n-din-barras" aria-hidden="true">
        {mesAMes.map((v, i) => (
          <span key={i}><i style={{ height: v ? `${(v / maior) * 100}%` : 0 }} /><small><b className="n-pc">{MESES_CURTOS[i]}</b><b className="n-cel">{MESES_CURTOS[i][0]}</b></small></span>
        ))}
      </div>
    </section>
  );
}

function RevisaoDoMes({ jogo }: { jogo: Jogo }) {
  const rev = janelaDaRevisao(jogo.hoje);
  const feita = jogo.rituais.some((x) => x.tipo === "mes" && x.chave === rev.mes && (x.notas as { nota?: number } | null)?.nota);
  return (
    <section className="n-v n-rev" aria-labelledby="n-t-rev">
      <div className="n-cab"><h2 id="n-t-rev">Revisão do mês</h2><span>{rev.aberta ? (feita ? "feita" : "aberta") : `abre em ${ddmm(rev.abreEm)}`}</span></div>
      <ol>
        {PERGUNTAS.map((p) => <li key={p.chave}>{p.titulo}</li>)}
        <li>Nota do mês, de 1 a 10</li>
      </ol>
      {rev.aberta && <Link to="/revisao" className={`n-b${feita ? "" : " n-principal"}`}>{feita ? "Ver a revisão" : "Fazer a revisão"}</Link>}
    </section>
  );
}
