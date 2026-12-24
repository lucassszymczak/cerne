// Hoje: "o que fazer agora", em cartões, na ordem fixa do CLAUDE.md.
import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { IconChevronRight, IconInbox, IconTrendingUp } from "@tabler/icons-react";
import { useSessao } from "../app/sessao";
import { useModoJogo } from "../app/modoJogo";
import { concluirMissao } from "../app/acoes";
import { Topo } from "../app/Casca";
import { GradeCartoes, NovosCartoes, useCartoes } from "./Cartoes";
import { pctTexto, useMetas } from "./Metas";
import { numerosEscolhidos, opcoesDeNumeros, type Numero } from "./numeros";
import { CartaoRitual } from "./Rituais";
import { NOME } from "../app/padroes";
import type { Jogo } from "../app/dados";
import { IconeBrilho, Moeda } from "../ui/Icones";
import { NumeroQueSobe, useEntrou, voarMoeda } from "../ui/ouro";
import { Anel, Check, Deslizar, Explica, GradeConsistencia, Medidor, type EstadoQuadrado } from "../ui/Jogo";
import { dataCurta, dataLonga, diaDaSemanaCurto, diaMes, numero, plural, saudacao } from "../ui/textos";
import { NOME_AREA } from "../ui/textos";
import { XP, diaDaTemporada, diaDoAno, diaLocal, diasNoAno, ehSemanaLeve, feitosHoje, podeCorrigir, somarDias, top3, travaDaMissao } from "../jogo";

export function Hoje({ jogo }: { jogo: Jogo }) {
  const r = jogo.rodada;
  const ligado = useModoJogo();
  const entrada = jogo.missoes.filter((m) => m.status === "entrada").length;
  // ordem fixa do CLAUDE.md (celular = ordem do documento); no computador, a grade reordena
  return (
    <main className="conteudo" aria-labelledby="titulo-hoje">
      <Topo sub={ligado ? `Temporada ${jogo.temporada.numero}` : jogo.hoje.slice(0, 4)} />
      <Saudacao jogo={jogo} ligado={ligado} />
      <div className={`hoje-novo${ligado ? " com-jogo" : ""}`}>
        <div className="h-numeros">
          <NumerosDoDia jogo={jogo} />
          {entrada > 0 && (
            <Link to="/missoes?ver=entrada" className="caixa-linha">
              <span><IconInbox size={18} stroke={1.8} aria-hidden="true" />{entrada} para triar na Caixa de entrada</span>
              <IconChevronRight size={18} stroke={1.8} aria-hidden="true" />
            </Link>
          )}
        </div>
        <div className="h-metas"><MetasDoAno jogo={jogo} /></div>
        <div className="h-top3"><Top3 jogo={jogo} /></div>
        {ligado && <div className="h-seudia"><SeuDia jogo={jogo} /></div>}
        <div className="h-novos"><NovosCartoes jogo={jogo} /></div>
        <div className="h-cartoes"><GradeCartoes jogo={jogo} /></div>
        {ligado && <div className="h-placar"><Placar jogo={jogo} /></div>}
        <div className="h-projetos"><Projetos jogo={jogo} /></div>
        <div className="h-ritual"><CartaoRitual jogo={jogo} /></div>
      </div>
      {ligado && <span className="so-leitor">{r ? `Rodada ${r}` : "Pré-temporada"}</span>}
    </main>
  );
}

function Saudacao({ jogo, ligado }: { jogo: Jogo; ligado: boolean }) {
  const { temporada: t, hoje, rodada } = jogo;
  const leve = rodada != null && ehSemanaLeve(t, rodada);
  return (
    <div className="saudacao">
      <span className="data">{dataLonga(hoje)}</span>
      <h1 id="titulo-hoje">{saudacao(jogo.agora)}, {jogo.preferencias.nome || NOME}</h1>
      {!ligado ? null : jogo.preTemporada ? (
        <span className="linha">Pré-temporada · a Temporada {t.numero} começa {dataCurta(t.inicio)}</span>
      ) : rodada ? (
        <span className="linha">Rodada {rodada} de {jogo.rodadasTotal} · dia {diaDaTemporada(t, hoje).dia} de {diaDaTemporada(t, hoje).total} da temporada</span>
      ) : (
        <span className="linha">Temporada {t.numero} encerrada</span>
      )}
      {ligado && (jogo.preTemporada || leve) && (
        <div className="etiquetas" style={{ marginTop: 6 }}>
          {jogo.preTemporada && <span className="pilula">Pré-temporada</span>}
          {leve && <span className="pilula ativa">Semana leve · vence com 3</span>}
        </div>
      )}
    </div>
  );
}

/** Um anel por área com a média das metas do ano; só aparece quando há metas. */
function MetasDoAno({ jogo }: { jogo: Jogo }) {
  const { ano, metas, pct, areas } = useMetas(jogo);
  if (metas.length === 0) return null;
  const media = metas.reduce((s, m) => s + pct(m), 0) / metas.length;
  return (
    <section className="cartao" aria-labelledby="t-metas-hoje">
      <div className="cartao-cab">
        <div><IconeBrilho nome="bandeira" tamanho={28} /><h2 id="t-metas-hoje">Metas de {ano}</h2></div>
        <Link to="/metas" className="pilula" aria-label={`Abrir as metas: ${metas.length} metas, ${pctTexto(media)}% do caminho`}>{metas.length} {metas.length === 1 ? "meta" : "metas"} · {pctTexto(media)}%</Link>
      </div>
      <div className="aneis-areas">
        {areas.map(({ area, anel }) => (
          <Link key={area} to="/metas" className="anel-area" aria-label={`${NOME_AREA[area]}: ${pctTexto(anel)}% em média`}>
            <span className="anel-com-numero"><Anel valor={anel} total={100} /><span aria-hidden="true">{pctTexto(anel)}%</span></span>
            <span className="legenda" aria-hidden="true">{NOME_AREA[area]}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** "4 de 10 feitos hoje", "20 de 365 dia do ano", os 2 números escolhidos e a barra do ano. */
function NumerosDoDia({ jogo }: { jogo: Jogo }) {
  const { dados, todos, doHoje } = useCartoes(jogo);
  const f = feitosHoje(doHoje, dados, top3(jogo.missoes, jogo.hoje), jogo.hoje);
  const total = diasNoAno(jogo.hoje), dia = diaDoAno(jogo.hoje);
  const escolhidos = numerosEscolhidos(opcoesDeNumeros(jogo, todos, dados), jogo.preferencias.numeros_hoje).map((o) => o.calcular());
  const lista: Numero[] = [
    { valor: String(f.feitos), de: `de ${f.total}`, legenda: "feitos hoje" },
    { valor: String(dia), de: `de ${total}`, legenda: "dia do ano" },
    ...escolhidos,
  ];
  const pct = (dia / total) * 100;
  return (
    <section className="cartao" aria-label="Números do dia">
      <div className="numeros-dia">
        {lista.map((n) => (
          <div key={n.legenda}>
            <div><span className="nd-valor">{n.valor}</span>{n.de && <span className="nd-de"> {n.de}</span>}</div>
            <span className="legenda">{n.legenda}</span>
          </div>
        ))}
      </div>
      <div className="barra-ano">
        <div className="barra-xp fina" role="img" aria-label={`${Math.floor(pct)}% do ano`}><div style={{ width: `${pct}%` }} /></div>
        <div className="status-linha"><span className="legenda">{jogo.hoje.slice(0, 4)}</span><span className="legenda">{Math.floor(pct)}% do ano</span></div>
      </div>
    </section>
  );
}

export function Consistencia({ jogo }: { jogo: Jogo }) {
  const { resultados, hoje, temporada: t } = jogo;
  const semanas: EstadoQuadrado[][] = resultados.map((res) =>
    res.dias.map((d) => (d.dia === hoje ? (d.estado === "vencido" ? "vencido" : "hoje") : d.estado === "vencido" ? "vencido" : d.estado === "nao_vencido" ? "nao" : "futuro")),
  );
  // dias que já contam: os que passaram, mais hoje se já vencido
  const todos = resultados.flatMap((x) => x.dias);
  const contam = todos.filter((d) => d.dia < hoje || (d.dia === hoje && d.estado === "vencido"));
  const vencidos = contam.filter((d) => d.estado === "vencido").length;
  const pct = contam.length ? Math.round((vencidos / contam.length) * 100) : 0;
  const atual = jogo.rodada ? resultados[jogo.rodada - 1] : null;
  return (
    <section className="cartao" aria-labelledby="t-consist">
      <div className="cartao-cab">
        <h2 id="t-consist">Consistência</h2>
        <span className="pilula">{jogo.preTemporada ? `começa ${diaMes(t.inicio)}` : `${vencidos} de ${contam.length} dias`}</span>
      </div>
      <GradeConsistencia semanas={semanas} leves={t.semanas_leves} />
      <div className="numeros">
        <div><span className="numero-painel">{pct}<sup>%</sup></span><span className="legenda">dias vencidos</span></div>
        <div>
          <span className="numero-painel">{atual?.diasVencidos ?? 0}<sup>/{atual?.meta ?? 5}</sup></span>
          <span className="legenda">{atual ? `rodada ${atual.rodada}` : "rodada"}</span>
        </div>
        <div><span className="numero-painel">{jogo.vencidas}<sup>/{jogo.rodadasTotal}</sup></span><span className="legenda">rodadas vencidas</span></div>
      </div>
      <span className="legenda">Colunas: semanas; linhas: dom a sáb. Cheio: vencido. Tracejado: hoje e semanas leves {t.semanas_leves.join(" e ")}.</span>
    </section>
  );
}

function Top3({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const ligado = useModoJogo();
  const [p, m2, m3] = top3(jogo.missoes, jogo.hoje) as Array<Jogo["missoes"][number] | null>;
  const area = (a?: string | null) => (a ? NOME_AREA[a as keyof typeof NOME_AREA] : "Sem área");
  return (
    <section className="cartao" aria-labelledby="t-top3">
      <div className="cartao-cab">
        <div><IconeBrilho nome="alvo" tamanho={28} /><h2 id="t-top3">Top 3 de hoje</h2></div>
        {p && <span className="pilula">comece pelo 1</span>}
      </div>
      <Explica termo="top3" />
      {p ? (
        <div className="interno destaque">
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            <span className="num-circulo" aria-hidden="true">1</span>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
              <span className="top-titulo" style={p.status === "feita" ? { textDecoration: "line-through", color: "var(--tx2)" } : undefined}>
                <span className="so-leitor">1. </span>{p.titulo}
              </span>
              <div className="etiquetas">
                <span className="pilula ativa">Missão principal</span>
                <span className="pilula">{area(p.area)}</span>
                {(ligado || p.status === "feita") && <span className="pilula">{p.status === "feita" ? "feita" : `+${XP.missaoPrincipal} XP`}</span>}
              </div>
            </div>
          </div>
          <Deslizar feito={p.status === "feita"} texto="Deslize para concluir a missão"
            onMudar={(f) => sync && !travaDaMissao(p, jogo.hoje, jogo.baus).travada && concluirMissao(sync, p.id, f)} />
          {p.status !== "feita" && (
            <div className="botoes">
              <Link to={`/foco?missao=${p.id}&min=90`} className="botao botao-principal crescer">Começar foco · 90 min</Link>
              <Link to={`/foco?missao=${p.id}&min=45`} className="botao">45 min</Link>
            </div>
          )}
        </div>
      ) : (
        <Link to="/ritual/abertura" className="botao tracejado">Escolha o Top 3 de hoje</Link>
      )}
      {[m2, m3].map((m, i) =>
        m ? (
          <div key={m.id} className={`linha-item${m.status === "feita" ? " feita" : ""}`}>
            <div>
              <button type="button" className="marcar" aria-pressed={m.status === "feita"} disabled={travaDaMissao(m, jogo.hoje, jogo.baus).travada}
                aria-label={`${m.status === "feita" ? "Desfazer" : "Concluir"} ${m.titulo}`}
                onClick={() => sync && !travaDaMissao(m, jogo.hoje, jogo.baus).travada && concluirMissao(sync, m.id, m.status !== "feita")}>
                <span><Check /></span>
              </button>
              <Link to={`/missoes/${m.id}`} className="titulo" style={{ color: "inherit", textDecoration: "none" }}>
                <span className="so-leitor">{i + 2}. </span>{m.titulo}
              </Link>
            </div>
            <span className="lado">{area(m.area)}{ligado ? ` · +${XP.missao}` : ""}</span>
          </div>
        ) : p ? (
          <Link key={i} to="/missoes?ver=hoje" className="linha-item" style={{ color: "var(--tx3)", textDecoration: "none", minHeight: 44 }}>
            <div><span className="num-circulo" style={{ background: "transparent", border: "1.5px dashed rgba(255,255,255,.3)", color: "var(--tx3)" }}>{i + 2}</span>
              <span style={{ marginLeft: 8 }}>Escolher a missão {i + 2}</span></div>
          </Link>
        ) : null,
      )}
      <Horarios jogo={jogo} />
    </section>
  );
}

const HORA = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hour12: false });

/** Horários de hoje: missões com hora, blocos de foco do dia e o fechamento, às 19:00. */
function Horarios({ jogo }: { jogo: Jogo }) {
  const itens = [
    ...jogo.missoes
      .filter((m) => m.data_planejada === jogo.hoje && m.status !== "arquivada" && (m as { hora?: string | null }).hora)
      .map((m) => ({ hora: String((m as { hora?: string }).hora).slice(0, 5), texto: m.titulo, lado: "missão" })),
    ...jogo.blocos.filter((b) => diaLocal(b.inicio) === jogo.hoje).map((b) => {
      const m = jogo.missoes.find((x) => x.id === b.missao_id);
      const r = jogo.rotinas.find((x) => x.id === b.rotina_id);
      return { hora: HORA.format(new Date(b.inicio)), texto: `Bloco de foco${m ? ` · ${m.titulo}` : r ? ` · ${r.nome}` : ""}`, lado: `${b.minutos_validos ?? b.duracao} min` };
    }),
    { hora: "19:00", texto: "Fechamento do dia", lado: "ritual" },
  ].sort((a, b) => a.hora.localeCompare(b.hora));
  return (
    <div className="horarios">
      <h3 className="legenda">Horários de hoje</h3>
      <ul>
        {itens.map((x, i) => (
          <li key={i}><span className="h-hora">{x.hora}</span><span className="h-texto">{x.texto}</span><span className="legenda">{x.lado}</span></li>
        ))}
      </ul>
    </div>
  );
}

function SeuDia({ jogo }: { jogo: Jogo }) {
  const { status, xpHoje, hoje } = jogo;
  const entrou = useEntrou(status.vencido);
  const principal = top3(jogo.missoes, hoje)[0];
  const rm = status.rotinaMinima;
  const faltas: string[] = [];
  if (!status.principal) faltas.push("a missão principal");
  if (rm.feitas < rm.total) faltas.push(rm.total - rm.feitas === 1 ? "1 rotina mínima" : `${rm.total - rm.feitas} rotinas mínimas`);
  const rodada = jogo.rodada ? jogo.resultados[jogo.rodada - 1] : null;
  const fimDaSemana = rodada && rodada.faltam > 0 ? ` Faltam ${plural(rodada.faltam, "dia", "dias")} para vencer a rodada.` : rodada ? " A rodada já está vencida." : "";
  return (
    <section className="cartao" aria-labelledby="t-dia">
      <div className="cartao-cab">
        <div><IconeBrilho nome="sol" tamanho={28} /><h2 id="t-dia">Seu dia</h2></div>
        <span className="pilula"><IconTrendingUp size={14} stroke={1.9} aria-hidden="true" />
          {status.vencido ? "dia vencido" : xpHoje.tetoAtingido ? "teto atingido" : "em andamento"}</span>
      </div>
      <Medidor xp={xpHoje.xp} />
      <div className="status">
        <div className="status-linha">
          <div><span className={`bolinha${status.principal ? " ok" : ""}`}><Check /></span><span>Missão principal</span></div>
          <span className="lado">{status.principal ? "feita" : principal ? "a fazer" : "não escolhida"}</span>
        </div>
        <div className="status-linha">
          <div><span className={`bolinha${rm.total > 0 && rm.feitas >= rm.total ? " ok" : ""}`}><Check /></span><span>Rotina mínima</span></div>
          <span className="lado">{rm.total > 0 ? `${rm.feitas} de ${rm.total}` : "nenhuma ainda"}</span>
        </div>
      </div>
      {status.vencido ? (
        <div className="aviso-ouro" role="status">
          <MoedaQueEntra entrou={entrou} />
          <div>
            <b>Dia vencido · +10 ouro</b>
            <span className="apoio">{status.coringa && !status.vencidoPorMerito ? "Coberto pelo coringa." : `${capital(diaDaSemanaLongo(hoje))} entra na rodada.`}{fimDaSemana}</span>
          </div>
        </div>
      ) : (
        <span className="apoio">Falta {juntar(faltas)} para vencer o dia.</span>
      )}
      <Explica termo="diaVencido" />
    </section>
  );
}

/** Moeda do "Dia vencido": quando o dia acaba de ser vencido, surge, gira e uma moeda voa até o saldo. */
function MoedaQueEntra({ entrou }: { entrou: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => { if (entrou && ref.current) voarMoeda(ref.current, 300); }, [entrou]);
  return <span ref={ref} style={{ display: "inline-flex" }}><Moeda key={entrou} tamanho={30} surgir={entrou > 0} girar={entrou > 0} /></span>;
}

function Placar({ jogo }: { jogo: Jogo }) {
  const { nivel: nv, ouro, xpHoje, hoje, temporada: t } = jogo;
  const rodada = jogo.rodada ? jogo.resultados[jogo.rodada - 1] : null;
  const domingo = rodada?.domingo ?? (jogo.preTemporada ? t.inicio : null);
  const coringas = new Set(jogo.registros.coringas.map((c) => c.data_coberta));
  const ontem = somarDias(hoje, -1);
  const pct = Math.round((nv.xpNoNivel / nv.custo) * 1000) / 10;
  return (
    <section className="cartao" aria-labelledby="t-placar">
      <h2 id="t-placar" className="so-leitor">Placar</h2>
      <div className="placar-topo">
        <div>
          <span className="legenda">Nível</span>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <span className="dot nivel-num">{nv.nivel}</span>
            <span className="apoio">{numero(jogo.xpTemporada.total)} XP</span>
          </div>
        </div>
        <Link to="/loja" className="placar-ouro" aria-label={`Ouro: ${numero(ouro.saldo)}. Abrir a Loja`}>
          <span className="legenda">Ouro</span>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span data-saldo-ouro style={{ display: "inline-flex" }}><Moeda tamanho={30} /></span><NumeroQueSobe valor={ouro.saldo} className="dot ouro-num" />
          </div>
        </Link>
      </div>
      <div className="barra-xp" role="img" aria-label={`${nv.xpNoNivel} de ${nv.custo} XP no nível ${nv.nivel}`}><div style={{ width: `${pct}%` }} /></div>
      <span className="legenda">Faltam {nv.faltam} XP para o nível {nv.nivel + 1} · hoje {xpHoje.xp} de 40</span>
      {domingo && (
        <div className="rodada">
          <div className="status-linha">
            <span style={{ fontWeight: 500 }}>{rodada ? `Rodada ${rodada.rodada}` : "Rodada 1"}</span>
            <span className="legenda">{rodada ? `${rodada.diasVencidos} de ${rodada.meta} · ${rodada.faltam > 0 ? `faltam ${rodada.faltam}` : "vencida"}` : `começa ${diaMes(t.inicio)}`}</span>
          </div>
          <div className="semana">
            {Array.from({ length: 7 }, (_, i) => {
              const dia = somarDias(domingo, i);
              const estado = rodada?.dias[i].estado ?? "futuro";
              const ehHoje = dia === hoje;
              const cls = coringas.has(dia) ? "coringa" : estado === "vencido" ? "vencido" : ehHoje ? "hoje" : estado === "nao_vencido" ? "nao" : "";
              const palavra = coringas.has(dia) ? "coringa" : estado === "vencido" ? "vencido" : ehHoje ? "hoje" : estado === "nao_vencido" ? "não vencido" : "por vir";
              const marca = cls === "vencido" ? <Check tamanho={17} /> : cls === "coringa" ? "C" : null;
              // ontem, dentro do prazo de correção, abre Corrigir ontem
              const corrige = dia === ontem && podeCorrigir(dia, hoje, jogo.baus).pode;
              return (
                <div key={dia}>
                  {corrige ? (
                    <Link to={`/ajustes/corrigir/${dia}`} className={`c ${cls} c-link`} aria-label={`${diaDaSemanaCurto(dia)}: ${palavra}. Corrigir ontem`}>{marca}</Link>
                  ) : (
                    <span className={`c ${cls}`} role="img" aria-label={`${diaDaSemanaCurto(dia)}: ${palavra}`}>{marca}</span>
                  )}
                  <span className={ehHoje ? "hoje-rot" : undefined} aria-hidden="true">{diaDaSemanaCurto(dia)}</span>
                </div>
              );
            })}
          </div>
          <Explica termo="rodada" />
        </div>
      )}
    </section>
  );
}

function Projetos({ jogo }: { jogo: Jogo }) {
  const ativos = jogo.projetos.filter((p) => p.status === "ativo");
  const meta = (p: { meta_id?: string | null }) => (p.meta_id ? jogo.metas.find((m) => m.id === p.meta_id)?.titulo : undefined);
  return (
    <section className="cartao" aria-labelledby="t-proj">
      <div className="cartao-cab">
        <div><IconeBrilho nome="bandeira" tamanho={28} /><h2 id="t-proj">Projetos</h2></div>
        <span className="pilula">{ativos.length} de 3 vagas</span>
      </div>
      {ativos.map((p) => {
        const fases = jogo.fases.filter((f) => f.projeto_id === p.id);
        const feitas = fases.filter((f) => f.concluida_em).length;
        const atual = Math.min(fases.length, feitas + 1);
        return (
          <Link key={p.id} to={`/projetos/${p.id}`} className="projeto-linha">
            <Anel valor={feitas} total={fases.length} />
            <div>
              <span className="nome">{p.nome}</span>
              <span className="legenda">{p.area ? NOME_AREA[p.area] : ""} · fase {atual} de {fases.length}{p.data_fim ? ` · até ${diaMes(p.data_fim)}` : ""}{meta(p) ? ` · meta: ${meta(p)}` : ""}</span>
            </div>
          </Link>
        );
      })}
      {Array.from({ length: Math.max(0, 3 - ativos.length) }, (_, i) => (
        <Link key={i} to="/largada" className="botao tracejado">Vaga livre · iniciar largada</Link>
      ))}
    </section>
  );
}

const SEMANA_LONGA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
function diaDaSemanaLongo(dia: string) {
  const [a, m, d] = dia.split("-").map(Number);
  return SEMANA_LONGA[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
}
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const juntar = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`);
