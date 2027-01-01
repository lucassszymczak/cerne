// Agenda (Etapa 8d): Mês com a % dos cartões e a consistência do mês (tela 06),
// Semana e Folha do dia (design/agenda-janela1, sem Mural, bilhetes nem sino).
import { AvisarNoCelular, useAvisoLigadoPorPadrao } from "./AjustesAvisos";
import { Bilhete, Mural, NovoBilhete, notasDe } from "./Mural";
import { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { IconBell, IconChevronLeft, IconChevronRight, IconPlus, IconTable, IconTrendingUp, IconX, IconLayoutGrid } from "@tabler/icons-react";
import { useSessao } from "../app/sessao";
import { useModoJogo } from "../app/modoJogo";
import { useVersoes } from "../app/versao";
import type { Jogo } from "../app/dados";
import { concluirMissao, criarMissaoNoDia } from "../app/acoes";
import {
  AREAS, comparacaoDeMeses, consistenciaDoMes, diaDaTemporada, diaLocal, diaVencido, diasDoMes, domingoDe, leituraDoMes,
  mesAnterior, pctDoDia, pctNoDia, LIMIAR_DIA_FORTE, somarDias, bilhetesDoDia, type Area, type Dia, type EstadoCelula,
} from "../jogo";
import { Anel, Check, reduzir } from "../ui/Jogo";
import { NOME_AREA, dataLonga } from "../ui/textos";
import { useCartoes } from "./Cartoes";
import { pctTexto } from "./Metas";
import "./agenda.css";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const LETRAS = ["D", "S", "T", "Q", "Q", "S", "S"];
const nomeMes = (mes: string) => MESES[Number(mes.slice(5, 7)) - 1];
const Maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const somarMeses = (mes: string, n: number) => {
  const [a, m] = mes.split("-").map(Number);
  const t = a * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
};
const diaSemana = (dia: Dia) => new Date(dia + "T12:00:00Z").getUTCDay();

type MissaoDia = Jogo["missoes"][number] & { hora?: string | null };

/** Missões de um dia: com hora primeiro (pela hora), depois as outras pelo Top 3 e pela criação. */
function missoesDoDia(jogo: Jogo, dia: Dia): MissaoDia[] {
  return (jogo.missoes as MissaoDia[])
    .filter((m) => m.data_planejada === dia && m.status !== "arquivada" && m.status !== "entrada")
    .sort((a, b) => {
      const ha = a.hora ? a.hora.slice(0, 5) : "99", hb = b.hora ? b.hora.slice(0, 5) : "99";
      return ha.localeCompare(hb) || (a.posicao_top3 ?? 9) - (b.posicao_top3 ?? 9) || (a.criado_em ?? "").localeCompare(b.criado_em ?? "");
    });
}

// ---------- Casca da Agenda ----------

export function Agenda({ jogo, aba }: { jogo: Jogo; aba: "mes" | "semana" | "dia" | "mural" }) {
  const navegar = useNavigate();
  const [novo, setNovo] = useState<Dia | null>(null);
  const [escolha, setEscolha] = useState(false);
  const [bilhete, setBilhete] = useState<{ dia: Dia | null } | null>(null);
  const { dia: diaAberto } = useParams();
  // no Novo Cerne, o Mural é uma tela própria: sem as abas Mês e Semana da agenda antiga
  const { app } = useVersoes();
  const soMural = aba === "mural" && app === "novo";
  const naParede = soMural ? notasDe(jogo).filter((n) => !n.arquivada).length : 0;
  const diaDoMais = aba === "dia" && diaAberto ? diaAberto : jogo.hoje;
  return (
    <main className={`conteudo agenda${soMural ? " t-mural" : ""}`} aria-labelledby="t-agenda">
      {!soMural && <div className="agenda-topo">
        <button type="button" className="redondo" aria-label="Voltar" onClick={() => (window.history.length > 1 ? navegar(-1) : navegar("/"))}>
          <IconChevronLeft size={22} stroke={1.8} aria-hidden="true" />
        </button>
        <button type="button" className="redondo" aria-label={aba === "mural" ? "Novo bilhete" : "Nova missão ou bilhete"}
          onClick={() => (aba === "mural" ? setBilhete({ dia: null }) : setEscolha(true))}>
          <IconPlus size={22} stroke={1.8} aria-hidden="true" />
        </button>
      </div>}
      {soMural ? (
        <div className="mural-cab">
          <div>
            <h1 id="t-agenda">Mural</h1>
            <span className="apoio">{naParede === 0 ? "Nenhum bilhete na parede." : naParede === 1 ? "1 bilhete na parede" : `${naParede} bilhetes na parede`}</span>
          </div>
          <button type="button" className="botao botao-principal" onClick={() => setBilhete({ dia: null })}><IconPlus size={20} stroke={2} aria-hidden="true" />Novo bilhete</button>
        </div>
      ) : <><div>
        <h1 id="t-agenda">Agenda</h1>
        <span className="apoio">{dataLonga(jogo.hoje)}</span>
      </div>
      <nav className="abas-agenda" aria-label="Mês, semana ou mural">
        <NavLink to="/agenda" end aria-current={aba === "mes" ? "page" : undefined}>Mês</NavLink>
        <NavLink to="/agenda/semana" aria-current={aba === "semana" ? "page" : undefined}>Semana</NavLink>
        <NavLink to="/agenda/mural" aria-current={aba === "mural" ? "page" : undefined}>Mural</NavLink>
      </nav></>}
      {aba === "mes" && <Mes jogo={jogo} />}
      {aba === "semana" && <Semana jogo={jogo} novo={setNovo} />}
      {aba === "dia" && <TelaDia jogo={jogo} />}
      {aba === "mural" && <Mural jogo={jogo} novo={() => setBilhete({ dia: null })} />}
      {escolha && <EscolhaDoMais fechar={() => setEscolha(false)}
        missao={() => { setEscolha(false); setNovo(diaDoMais); }} bilhete={() => { setEscolha(false); setBilhete({ dia: diaDoMais }); }} />}
      {bilhete && <NovoBilhete jogo={jogo} dia={bilhete.dia} fixar={aba === "mural"} fechar={() => setBilhete(null)}
        aoColar={(id) => aba === "mural" && navegar(`/agenda/mural?nota=${id}`, { replace: true })} />}
      {novo && <NovaMissao dia={novo} fechar={() => setNovo(null)} padrao={(jogo.preferencias as { antecedencia_padrao_min?: number }).antecedencia_padrao_min ?? 10} />}
    </main>
  );
}

// ---------- Mês (tela 06) ----------

function Mes({ jogo }: { jogo: Jogo }) {
  const navegar = useNavigate();
  const ligado = useModoJogo();
  const [params, setParams] = useSearchParams();
  const mesHoje = jogo.hoje.slice(0, 7);
  const mes = /^\d{4}-\d{2}$/.test(params.get("mes") ?? "") ? params.get("mes")! : mesHoje;
  const [arrancando, setArrancando] = useState(false);
  const { dados, doHoje } = useCartoes(jogo);
  const cons = useMemo(() => consistenciaDoMes(doHoje, dados, mes, jogo.hoje), [doHoje, dados, mes, jogo.hoje]);
  const irPara = (m: string) => setParams(m === mesHoje ? {} : { mes: m }, { replace: true });
  const arrancar = () => {
    if (reduzir()) { irPara(somarMeses(mes, 1)); return; }
    setArrancando(true);
    window.setTimeout(() => { setArrancando(false); irPara(somarMeses(mes, 1)); }, 520);
  };
  const dias = diasDoMes(mes);
  const vazios = diaSemana(dias[0]);
  const notas = notasDe(jogo);
  return (
    <div className="agenda-grade">
      <div className="agenda-principal">
        <section className={`folha-mes${arrancando ? " arrancando" : ""}`} aria-labelledby="t-mes">
          <div className="folha-mes-cab">
            <h2 id="t-mes">{Maiuscula(nomeMes(mes))}</h2>
            <span>{mes.slice(0, 4)}</span>
          </div>
          <div className="mes-nav">
            <button type="button" aria-label="Mês anterior" onClick={() => irPara(somarMeses(mes, -1))}><IconChevronLeft size={18} stroke={1.9} aria-hidden="true" /></button>
            <button type="button" disabled={mes === mesHoje} onClick={() => irPara(mesHoje)}>Hoje</button>
            <button type="button" aria-label="Próximo mês" onClick={() => irPara(somarMeses(mes, 1))}><IconChevronRight size={18} stroke={1.9} aria-hidden="true" /></button>
          </div>
          <div className="cal" role="grid" aria-labelledby="t-mes">
            <div role="row" className="cal-sem">{LETRAS.map((l, i) => <span key={i} role="columnheader" aria-label={SEMANA[i]}>{l}</span>)}</div>
            <div className="cal-dias">
              {Array.from({ length: vazios }, (_, i) => <span key={`v${i}`} aria-hidden="true" />)}
              {dias.map((dia) => {
                const pct = dia < jogo.hoje ? pctDoDia(cons, dia) : null;
                const venc = ligado && dia < jogo.hoje && diaVencido(jogo.registros, dia);
                const n = Number(dia.slice(8));
                const nb = bilhetesDoDia(notas, dia);
                const rotulo = [`${n} de ${nomeMes(mes)}`, dia === jogo.hoje ? "hoje" : "", pct != null ? `${pctTexto(pct)}% dos cartões` : "", venc ? "dia vencido" : "",
                  nb.length ? `bilhete${nb.length > 1 ? "s" : ""}: ${nb.map((b) => b.titulo).join(", ")}` : ""].filter(Boolean).join(", ");
                return (
                  <button key={dia} type="button" role="gridcell" aria-label={rotulo}
                    className={`cal-dia${dia === jogo.hoje ? " hoje" : ""}${dia > jogo.hoje ? " futuro" : ""}`} onClick={() => navegar(`/agenda/dia/${dia}`)}>
                    <span className="cal-n"><span className="cal-num">{n}</span>{venc && <span className="cal-venc"><Check tamanho={12} /></span>}</span>
                    {bilhetesDoDia(notas, dia).length > 0 && (
                      <>
                        <span className="cal-pontas" aria-hidden="true">{bilhetesDoDia(notas, dia).slice(0, 3).map((b) => <span key={b.id} className={`ponta cor-${b.cor}`} />)}</span>
                        <span className="cal-bilhetes" aria-hidden="true">{bilhetesDoDia(notas, dia).slice(0, 2).map((b) => <span key={b.id} className={`cal-bilhete cor-${b.cor}`}>{b.titulo}</span>)}</span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          {ligado && <p className="folha-mes-legenda">O visto marca os dias vencidos.</p>}
          <button type="button" className="arrancar" onClick={arrancar} aria-label="Arrancar a folha e ir para o próximo mês"><span aria-hidden="true">puxe para arrancar</span></button>
        </section>
        <FaixaCartoes cons={cons} dias={dias} hoje={jogo.hoje} />
        <Consistencia jogo={jogo} mesInicial={mes} />
      </div>
      <aside className="agenda-lado" aria-label="Hoje">
        <FolhaDoDia jogo={jogo} dia={jogo.hoje} compacta />
      </aside>
    </div>
  );
}

const SIMBOLO: Record<EstadoCelula, string> = { cheio: "completa ou meta batida", meio: "mínima", vazio: "não feito", hoje: "hoje", futuro: "por vir", antes: "o cartão ainda não existia" };

function Consistencia({ jogo, mesInicial }: { jogo: Jogo; mesInicial: string }) {
  const { dados, doHoje } = useCartoes(jogo);
  const mesHoje = jogo.hoje.slice(0, 7);
  const opcoes = [3, 2, 1, 0].map((k) => somarMeses(mesHoje, -k));
  const [escolha, setEscolha] = useState<string | null>(null);
  const mes = escolha ?? (mesInicial <= mesHoje ? mesInicial : mesHoje);
  const [tabela, setTabela] = useState(false);
  const cons = useMemo(() => consistenciaDoMes(doHoje, dados, mes, jogo.hoje), [doHoje, dados, mes, jogo.hoje]);
  const anterior = useMemo(() => consistenciaDoMes(doHoje, dados, mesAnterior(mes), jogo.hoje), [doHoje, dados, mes, jogo.hoje]);
  const leitura = leituraDoMes(cons);
  const comp = comparacaoDeMeses(cons, anterior);
  const temAnterior = comp.some((x) => x.anterior != null);
  return (
    <>
      <section className="cartao" aria-labelledby="t-cons">
        <h2 id="t-cons">Consistência de {nomeMes(mes)}</h2>
        <div className="chips-quebra" role="radiogroup" aria-label="Mês da consistência">
          {(opcoes.includes(mes) ? opcoes : [...opcoes.slice(1), mes]).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={m === mes} className={`pilula${m === mes ? " ativa" : ""}`} onClick={() => setEscolha(m)}>
              {nomeMes(m).slice(0, 3)}<span className="so-leitor"> de {m.slice(0, 4)}</span>
            </button>
          ))}
        </div>
        {cons.diasContados === 0 ? (
          <span className="apoio">Ainda sem dias fechados neste mês.</span>
        ) : (
          <>
            <div className="cons-numeros">
              <div><span className="nd-valor">{cons.media != null ? pctTexto(cons.media) : "—"}</span><sup>%</sup><span className="legenda">consistência média</span></div>
              <div><span className="nd-valor">{cons.diasFortes}</span><sup>/{cons.diasContados}</sup><span className="legenda">dias com 80% ou mais</span></div>
            </div>
            <div className="botoes">
              <button type="button" className="pilula" aria-pressed={tabela} onClick={() => setTabela((x) => !x)}>
                {tabela ? <IconLayoutGrid size={14} stroke={1.9} aria-hidden="true" /> : <IconTable size={14} stroke={1.9} aria-hidden="true" />}{tabela ? "Ver em grade" : "Ver em tabela"}
              </button>
            </div>
            {tabela ? (
              <table className="cons-tabela">
                <caption className="so-leitor">Consistência de {nomeMes(mes)} por cartão</caption>
                <thead><tr><th scope="col">Cartão</th><th scope="col">%</th><th scope="col">Dias feitos</th></tr></thead>
                <tbody>
                  {cons.linhas.map((l) => (
                    <tr key={l.cartao.id}><th scope="row">{l.cartao.nome}</th><td>{l.pct != null ? `${pctTexto(l.pct)}%` : "—"}</td><td>{l.contados ? `${l.feitos} de ${l.contados}` : "ainda não existia"}</td></tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="cons-grade" aria-hidden="true">
                {cons.linhas.map((l) => (
                  <div key={l.cartao.id} className="cons-linha">
                    <span className="cons-nome">{l.cartao.nome}</span>
                    <span className="cons-pct">{l.pct != null ? `${pctTexto(l.pct)}%` : "—"}</span>
                    <span className="cons-celulas" style={{ gridTemplateColumns: `repeat(${l.celulas.length}, minmax(0, 1fr))` }}>
                      {l.celulas.map((c) => <span key={c.dia} className={`cc cc-${c.estado}`} title={`${Number(c.dia.slice(8))}: ${SIMBOLO[c.estado]}`} />)}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {!tabela && (
              <ul className="so-leitor">
                {cons.linhas.map((l) => <li key={l.cartao.id}>{l.cartao.nome}: {l.pct != null ? `${pctTexto(l.pct)}%, ${l.feitos} de ${l.contados} dias` : "ainda não existia"}</li>)}
              </ul>
            )}
            <span className="legenda">Cheio: completa ou meta batida · meio: versão mínima · vazio: não feito. Tracejado: hoje.</span>
            {leitura && (
              <div className="leitura-dados">
                <IconTrendingUp size={16} stroke={1.9} aria-hidden="true" />
                <div><span className="legenda">Leitura dos seus dados</span><p>{leitura}</p></div>
              </div>
            )}
          </>
        )}
      </section>
      {temAnterior && cons.diasContados > 0 && <Comparacao mes={mes} comp={comp} />}
    </>
  );
}

function Comparacao({ mes, comp }: { mes: string; comp: ReturnType<typeof comparacaoDeMeses> }) {
  const a = nomeMes(mes), b = nomeMes(mesAnterior(mes));
  const txt = (x: number | null) => (x == null ? "—" : `${pctTexto(x)}%`);
  return (
    <section className="cartao" aria-labelledby="t-comp">
      <h2 id="t-comp">{Maiuscula(a)} e {b}</h2>
      <span className="apoio">% de dias feitos de cada cartão.</span>
      <div className="comp-lista">
        {comp.map((x) => (
          <div key={x.cartao.id} className="comp-linha" role="img" aria-label={`${x.cartao.nome}: ${a} ${txt(x.atual)}, ${b} ${txt(x.anterior)}`}>
            <span>{x.cartao.nome}</span>
            <span className="comp-barras" aria-hidden="true">
              <span className="cb atual"><span style={{ width: `${x.atual ?? 0}%` }} /></span>
              <span className="cb anterior"><span style={{ width: `${x.anterior ?? 0}%` }} /></span>
            </span>
            <span className="legenda" aria-hidden="true">{txt(x.atual)} · {txt(x.anterior)}</span>
          </div>
        ))}
      </div>
      <span className="legenda">Barra colorida: {a} · barra clara: {b}.</span>
    </section>
  );
}

// ---------- Folha do dia ----------

function TelaDia({ jogo }: { jogo: Jogo }) {
  const { dia } = useParams();
  const valido = dia && /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia : jogo.hoje;
  return (
    <div className="agenda-estreita">
      <div className="botoes">
        <Link className="pilula" to={`/agenda/dia/${somarDias(valido, -1)}`} aria-label="Dia anterior"><IconChevronLeft size={16} stroke={1.9} aria-hidden="true" /></Link>
        <Link className="pilula" to={`/agenda/dia/${jogo.hoje}`} aria-disabled={valido === jogo.hoje}>Hoje</Link>
        <Link className="pilula" to={`/agenda/dia/${somarDias(valido, 1)}`} aria-label="Próximo dia"><IconChevronRight size={16} stroke={1.9} aria-hidden="true" /></Link>
      </div>
      <FolhaDoDia jogo={jogo} dia={valido} />
    </div>
  );
}

/** Faixa de papel "Cartões feitos por dia": uma barra por dia, do zero; vermelho a partir de 80%. */
function FaixaCartoes({ cons, dias, hoje }: { cons: ReturnType<typeof consistenciaDoMes>; dias: Dia[]; hoje: Dia }) {
  const barras = dias.map((dia) => ({ dia, pct: dia > hoje ? null : pctNoDia(cons, dia) }));
  const marcas = [1, 8, 15, 22, 29].filter((n) => n <= dias.length);
  const iHoje = dias.indexOf(hoje);
  const colunas = { gridTemplateColumns: `repeat(${dias.length}, minmax(0, 1fr))` };
  return (
    <section className="faixa-cartoes" aria-labelledby="t-faixa">
      <h2 id="t-faixa">Cartões feitos por dia</h2>
      <div className="fx-barras" style={colunas} aria-hidden="true">
        {barras.map(({ dia, pct }) => (
          <div key={dia} className={`fx-col${dia === hoje ? " hoje" : ""}${dia > hoje ? " futuro" : ""}`}>
            <span className="fx-num">{pct != null ? pctTexto(pct) : ""}</span>
            <span className="fx-trilho">
              {pct != null && <span className={`fx-barra${pct >= LIMIAR_DIA_FORTE ? " forte" : ""}`} style={{ height: `${pct}%` }} />}
            </span>
          </div>
        ))}
      </div>
      <div className="fx-rotulos" style={colunas} aria-hidden="true">
        {marcas.map((n) => <span key={n} style={{ gridColumn: `${n} / span 1` }}>{n}</span>)}
      </div>
      {iHoje >= 0 && <div className="fx-rotulos hoje" style={colunas} aria-hidden="true"><span style={{ gridColumn: `${iHoje + 1} / span 1` }}>hoje</span></div>}
      <ul className="so-leitor">
        {barras.filter((b) => b.pct != null).map((b) => <li key={b.dia}>{Number(b.dia.slice(8))}{b.dia === hoje ? " (hoje)" : ""}: {pctTexto(b.pct!)}% dos cartões</li>)}
      </ul>
    </section>
  );
}

function FolhaDoDia({ jogo, dia, compacta }: { jogo: Jogo; dia: Dia; compacta?: boolean }) {
  const navegar = useNavigate();
  const ligado = useModoJogo();
  const itens = missoesDoDia(jogo, dia);
  const t = jogo.temporada;
  const naTemporada = ligado && dia >= t.inicio && dia <= t.fim;
  const rodada = naTemporada ? jogo.resultados.find((x) => x.domingo === domingoDe(dia))?.rodada ?? null : null;
  const sem = SEMANA[diaSemana(dia)];
  const id = `t-folha-${dia}`;
  // ao lado: o bilhete do dia que não é a própria linha de uma missão (fixado primeiro)
  const doDia = bilhetesDoDia(notasDe(jogo), dia).filter((b) => !b.missao_id || !itens.some((m) => m.id === b.missao_id) || b.fixada);
  const ladoBilhete = doDia[0];
  const { dados, doHoje } = useCartoes(jogo);
  const pctDia = useMemo(() => (dia > jogo.hoje ? null : pctNoDia(consistenciaDoMes(doHoje, dados, dia.slice(0, 7), jogo.hoje), dia)), [doHoje, dados, dia, jogo.hoje]);
  return (
    <section className={`folha-dia${compacta ? " compacta" : ""}`} aria-labelledby={id}>
      <div className={`fd-cab${ladoBilhete && !compacta ? " com-bilhete" : ""}`}>
        <span className="fd-mes">{nomeMes(dia.slice(0, 7))} de {dia.slice(0, 4)}</span>
        <div className="fd-data">
          <h2 id={id}><span className="fd-num">{Number(dia.slice(8))}</span><span className="fd-sem">{sem}{["sábado", "domingo"].includes(sem) ? "" : "-feira"}</span></h2>
          {pctDia != null && <span className="fd-pct">{pctTexto(pctDia)}% dos cartões feitos</span>}
        </div>
        {naTemporada && rodada && <span className="fd-sub">rodada {rodada} · dia {diaDaTemporada(t, dia).dia} de {diaDaTemporada(t, dia).total}</span>}
        {compacta && <Link to={`/agenda/dia/${dia}`} className="pilula fd-abrir">Abrir o dia</Link>}
        {ladoBilhete && !compacta && <div className="fd-bilhete"><Bilhete n={ladoBilhete} jogo={jogo} abrir={() => navegar(`/agenda/mural?nota=${ladoBilhete.id}`)} /></div>}
      </div>
      {ladoBilhete && compacta && <div className="fd-bilhete compacto"><Bilhete n={ladoBilhete} jogo={jogo} abrir={() => navegar(`/agenda/mural?nota=${ladoBilhete.id}`)} /></div>}
      <ul className="fd-linhas" aria-label={`Compromissos de ${Number(dia.slice(8))} de ${nomeMes(dia.slice(0, 7))}`}>
        {itens.map((m) => <LinhaMissao key={m.id} jogo={jogo} m={m} />)}
        <LinhaVazia dia={dia} />
      </ul>
    </section>
  );
}

function LinhaMissao({ jogo, m }: { jogo: Jogo; m: MissaoDia }) {
  const { sync } = useSessao();
  const feita = m.status === "feita";
  // o passado não muda: missão feita num dia que já passou não se desmarca daqui
  const travada = feita && !!m.feita_em && diaLocal(m.feita_em) < jogo.hoje;
  const lembrar = (m as { lembrar_em?: string | null }).lembrar_em;
  const horaAviso = lembrar ? new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(lembrar)) : null;
  const sub = [m.posicao_top3 === 1 && m.data_planejada === jogo.hoje ? "missão principal" : null, horaAviso && !feita ? `lembrete às ${horaAviso}` : null, m.area ? NOME_AREA[m.area] : null].filter(Boolean).join(" · ");
  return (
    <li className={`fd-linha${feita ? " feita" : ""}`}>
      <input type="checkbox" className="fd-caixa" checked={feita} disabled={travada || !sync} aria-label={`${feita ? "Reabrir" : "Concluir"} ${m.titulo}`}
        onChange={() => sync && concluirMissao(sync, m.id, !feita)} />
      <span className="fd-hora">{m.hora ? m.hora.slice(0, 5) : ""}</span>
      <span className="fd-txt">
        <Link to={`/missoes/${m.id}`} className="fd-titulo">{m.titulo}</Link>
        {sub && <span className="fd-meta">{sub}</span>}
      </span>
      {horaAviso && !feita && <IconBell className="fd-sino" size={18} stroke={1.9} aria-label={`com aviso às ${horaAviso}`} />}
    </li>
  );
}

function LinhaVazia({ dia }: { dia: Dia }) {
  const { sync } = useSessao();
  const [texto, setTexto] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const id = `linha-${dia}`;
  return (
    <li className="fd-linha vazia">
      <label htmlFor={id} className="so-leitor">Escrever um compromisso em {Number(dia.slice(8))} de {nomeMes(dia.slice(0, 7))}</label>
      <span aria-hidden="true" className="fd-mais">+</span>
      <input id={id} ref={ref} className="fd-escrever" value={texto} maxLength={200} placeholder="toque para escrever"
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={async (e) => {
          if (e.key !== "Enter" || !texto.trim() || !sync) return;
          e.preventDefault();
          await criarMissaoNoDia(sync, texto, dia);
          setTexto("");
          ref.current?.focus();
        }} />
    </li>
  );
}

// ---------- Semana ----------

function Semana({ jogo, novo }: { jogo: Jogo; novo: (d: Dia) => void }) {
  const ligado = useModoJogo();
  const [params, setParams] = useSearchParams();
  const pedida = params.get("semana");
  const domingo = pedida && /^\d{4}-\d{2}-\d{2}$/.test(pedida) ? domingoDe(pedida) : domingoDe(jogo.hoje);
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(domingo, i));
  const ir = (d: Dia) => setParams(d === domingoDe(jogo.hoje) ? {} : { semana: d }, { replace: true });
  const todas = dias.flatMap((d) => missoesDoDia(jogo, d));
  const feitas = todas.filter((m) => m.status === "feita").length;
  const rodada = ligado ? jogo.resultados.find((x) => x.domingo === domingo) : undefined;
  const fim = dias[6];
  const titulo = domingo.slice(5, 7) === fim.slice(5, 7)
    ? `${Number(domingo.slice(8))} a ${Number(fim.slice(8))} de ${nomeMes(fim.slice(0, 7))}`
    : `${Number(domingo.slice(8))} de ${nomeMes(domingo.slice(0, 7))} a ${Number(fim.slice(8))} de ${nomeMes(fim.slice(0, 7))}`;
  return (
    <div className="agenda-estreita">
      <div className="semana-cab">
        <h2>{titulo}</h2>
        {rodada && <span className="pilula">rodada {rodada.rodada}</span>}
      </div>
      <div className="botoes">
        <button type="button" className="pilula" aria-label="Semana anterior" onClick={() => ir(somarDias(domingo, -7))}><IconChevronLeft size={16} stroke={1.9} aria-hidden="true" /></button>
        <button type="button" className="pilula" disabled={domingo === domingoDe(jogo.hoje)} onClick={() => ir(domingoDe(jogo.hoje))}>Esta semana</button>
        <button type="button" className="pilula" aria-label="Próxima semana" onClick={() => ir(somarDias(domingo, 7))}><IconChevronRight size={16} stroke={1.9} aria-hidden="true" /></button>
      </div>
      <section className="caderno" aria-label={`Semana de ${titulo}`}>
        {dias.map((d, i) => {
          const itens = missoesDoDia(jogo, d);
          const venc = ligado && d < jogo.hoje && diaVencido(jogo.registros, d);
          return (
            <div key={d} className="cad-dia">
              <div className="cad-lado">
                <span className="cad-sem">{SEMANA[i]}</span>
                <Link to={`/agenda/dia/${d}`} className={`cad-num${d === jogo.hoje ? " hoje" : ""}`} aria-label={`Abrir ${Number(d.slice(8))} de ${nomeMes(d.slice(0, 7))}`}>{Number(d.slice(8))}</Link>
                {venc && <span className="cad-venc"><Check tamanho={13} />vencido</span>}
                {d === jogo.hoje && <span className="cad-hoje">hoje</span>}
                <button type="button" className="cad-mais" aria-label={`Nova missão em ${SEMANA[i]}, ${Number(d.slice(8))}`} onClick={() => novo(d)}>+</button>
              </div>
              <ul className="fd-linhas">
                {itens.length === 0 ? <li className="fd-linha vazia"><span className="fd-meta">Nada marcado.</span></li> : itens.map((m) => <LinhaMissao key={m.id} jogo={jogo} m={m} />)}
              </ul>
            </div>
          );
        })}
        <div className="cad-rodape">
          {rodada ? (
            <>
              <div className="anel-com-numero" aria-hidden="true"><Anel valor={rodada.diasVencidos} total={rodada.meta} /><span>{rodada.diasVencidos}/{rodada.meta}</span></div>
              <div><b>Rodada {rodada.rodada}: {rodada.diasVencidos} de {rodada.meta} dias vencidos</b><span>{feitas} de {todas.length} compromissos feitos nesta semana</span></div>
            </>
          ) : (
            <div><b>{feitas} de {todas.length} compromissos feitos nesta semana</b></div>
          )}
        </div>
      </section>
      <span className="legenda">{ligado ? "Os vistos são os dias vencidos. " : ""}Toque no + para escrever na linha do dia.</span>
    </div>
  );
}

// ---------- "+" da Agenda: missão com data e hora ----------

function NovaMissao({ dia, fechar, padrao }: { dia: Dia; fechar: () => void; padrao: number }) {
  const { sync } = useSessao();
  const [titulo, setTitulo] = useState("");
  const [data, setData] = useState(dia);
  const [hora, setHora] = useState("");
  const [area, setArea] = useState<Area | "">("");
  const avisarPorPadrao = useAvisoLigadoPorPadrao();
  const [antes, setAntes] = useState<number | null | undefined>(undefined); // undefined: ainda não mexeu
  const antecedencia = antes === undefined ? (avisarPorPadrao ? padrao : null) : antes;
  return createPortal(
    <div className="veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <form className="folha" role="dialog" aria-modal="true" aria-labelledby="t-nova-missao" onSubmit={async (e) => {
        e.preventDefault();
        if (!sync || !titulo.trim() || !data) return;
        await criarMissaoNoDia(sync, titulo, data, hora || null, area || null, hora ? antecedencia : null);
        fechar();
      }}>
        <div className="folha-cab">
          <h2 id="t-nova-missao">Nova missão</h2>
          <button type="button" className="redondo" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} /></button>
        </div>
        <div><label className="rotulo" htmlFor="nm-titulo">O que é</label>
          <input id="nm-titulo" className="campo" autoFocus value={titulo} maxLength={200} onChange={(e) => setTitulo(e.target.value)} /></div>
        <div className="dois">
          <div><label className="rotulo" htmlFor="nm-dia">Dia</label>
            <input id="nm-dia" type="date" className="campo" value={data} onChange={(e) => setData(e.target.value)} /></div>
          <div><label className="rotulo" htmlFor="nm-hora">Hora (opcional)</label>
            <input id="nm-hora" type="time" className="campo" value={hora} onChange={(e) => setHora(e.target.value)} /></div>
        </div>
        <div><label className="rotulo" htmlFor="nm-area">Área (opcional)</label>
          <select id="nm-area" className="campo" value={area} onChange={(e) => setArea(e.target.value as Area | "")}>
            <option value="">Sem área</option>
            {AREAS.map((a) => <option key={a} value={a}>{NOME_AREA[a]}</option>)}
          </select></div>
        {hora && <AvisarNoCelular antecedencia={antecedencia} padrao={padrao} mudar={setAntes} />}
        <div className="botoes">
          <button type="button" className="botao" onClick={fechar}>Cancelar</button>
          <button type="submit" className="botao botao-principal crescer" disabled={!titulo.trim() || !data || !sync}>Marcar na agenda</button>
        </div>
      </form>
    </div>,
    document.body,
  );
}


// ---------- + da Agenda: missão ou bilhete ----------

function EscolhaDoMais({ fechar, missao, bilhete }: { fechar: () => void; missao: () => void; bilhete: () => void }) {
  return createPortal(
    <div className="veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <div className="folha" role="dialog" aria-modal="true" aria-labelledby="t-escolha">
        <div className="folha-cab">
          <h2 id="t-escolha">O que marcar?</h2>
          <button type="button" className="redondo" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} /></button>
        </div>
        <button type="button" className="escolha-mais" onClick={missao} autoFocus>
          <span>Missão</span><span className="legenda">o que precisa ser feito, com dia e hora</span>
        </button>
        <button type="button" className="escolha-mais" onClick={bilhete}>
          <span>Bilhete</span><span className="legenda">o que você quer ver na parede</span>
        </button>
      </div>
    </div>,
    document.body,
  );
}
