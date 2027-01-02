// Agenda nova (docs/novo-cerne.md, seção 9): Dia, Semana e Mês, Sem horário e a caixa de frase.
// Nada se alcança deslizando para o lado: no celular, a Semana vira uma lista por dia.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as PE, type RefObject } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { IconChevronLeft, IconChevronRight, IconClockPlus, IconPlus } from "@tabler/icons-react";
import { useSessao } from "../../app/sessao";
import {
  anelDoDia, diasDaSemana, domingoDe, dividirLargura, emHora, horaArrastada, horasDaGrade, proximoHorarioLivre, somarDias, top3,
  travaDaMissao, type Dia,
} from "../../jogo";
import { NOME_AREA } from "../../ui/textos";
import type { Jogo } from "../../app/dados";
import { useCartoes } from "../../telas/Cartoes";
import { corDaArea } from "../areas";
import { ehDiaDificil } from "../useAnel";
import { useAvisoNovo } from "../Aviso";
import { EditorCompromisso, type AbrirEditor } from "./Editor";
import { CaixaFrase } from "./CaixaFrase";
import { comNota, itensDosDias, type ItemAg, type MissaoAg } from "./itens";
import { NomeComNota } from "./Anotacao";
import "../novo.css";

export type Visao = "dia" | "semana" | "mes";
const CHAVE = "cerne.agenda.visao";
const PX_HORA = 56, PX_HORA_MIN = 24;
const lerVisao = (): Visao => { try { const v = localStorage.getItem(CHAVE); return v === "dia" || v === "semana" || v === "mes" ? v : "semana"; } catch { return "semana"; } };
const HORA_AGORA = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hour12: false });
const agoraMin = (d: Date) => { const [h, m] = HORA_AGORA.format(d).split(":").map(Number); return h * 60 + m; };
const SEM = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const SEM_C = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const dSem = (d: Dia) => new Date(`${d}T12:00:00Z`).getUTCDay();
const nDia = (d: Dia) => +d.slice(8, 10);
const nMes = (d: Dia) => +d.slice(5, 7) - 1;
/** Hora curta para os quadradinhos do mês: 8h, 10h30. */
const horaCurta = (min: number) => `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, "0") : ""}`;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const rotuloItem = (e: ItemAg) => `${emHora(e.ini)} às ${emHora(e.fim)}, ${e.titulo}${comNota(e) ? ", com anotação" : ""}, ${e.area ? NOME_AREA[e.area] : "sem área"}${e.feito ? ", feito" : ""}`;

function useComputador() {
  const q = "(min-width: 1024px)";
  const [sim, setSim] = useState(() => !!window.matchMedia?.(q).matches);
  useEffect(() => {
    const m = window.matchMedia?.(q);
    if (!m) return;
    const f = () => setSim(m.matches);
    m.addEventListener?.("change", f);
    return () => m.removeEventListener?.("change", f);
  }, []);
  return sim;
}

/** Altura livre de um elemento, para o calendário caber na tela do computador (0 enquanto não mediu). */
function useAltura(alvo: RefObject<HTMLElement>, ligado: boolean) {
  const [h, setH] = useState(0);
  useEffect(() => {
    const el = alvo.current;
    if (!ligado || !el || typeof ResizeObserver === "undefined") { setH(0); return; }
    const medir = () => setH(el.clientHeight);
    medir();
    const o = new ResizeObserver(medir);
    o.observe(el);
    return () => o.disconnect();
  }, [ligado, alvo]);
  return h;
}

/** Mês em grade: só as semanas que têm dias do mês (de 4 a 6), a partir do domingo antes do dia 1. */
export function diasDoMes(dia: Dia): Dia[] {
  const mes = dia.slice(0, 7);
  const ini = domingoDe(`${mes}-01` as Dia);
  const dias: Dia[] = [];
  for (let s = 0; s < 6; s++) {
    const semana = Array.from({ length: 7 }, (_, i) => somarDias(ini, s * 7 + i));
    if (semana.some((d) => d.slice(0, 7) === mes)) dias.push(...semana);
  }
  return dias;
}
const somarMes = (dia: Dia, n: number): Dia => {
  let a = +dia.slice(0, 4), m = +dia.slice(5, 7) + n;
  while (m > 12) { m -= 12; a++; } while (m < 1) { m += 12; a--; }
  return `${a}-${String(m).padStart(2, "0")}-01` as Dia;
};

export default function AgendaNova({ jogo, visao: visaoRota }: { jogo: Jogo; visao?: Visao }) {
  const { dia: diaRota } = useParams();
  const ir = useNavigate();
  const visao = visaoRota ?? lerVisao();
  const dia = (diaRota && /^\d{4}-\d{2}-\d{2}$/.test(diaRota) ? diaRota : jogo.hoje) as Dia;
  useEffect(() => { try { localStorage.setItem(CHAVE, visao); } catch { /* modo privado */ } }, [visao]);
  const pc = useComputador();
  const { avisar, el: aviso } = useAvisoNovo();
  const [editor, setEditor] = useState<AbrirEditor | null>(null);

  const dias: Dia[] = visao === "dia" ? [dia] : visao === "semana" ? diasDaSemana(domingoDe(dia)) : diasDoMes(dia);
  const passo = (n: number) => ir(`/agenda/${visao}/${visao === "dia" ? somarDias(dia, n) : visao === "semana" ? somarDias(dia, 7 * n) : somarMes(dia, n)}`);
  const titulo = visao === "dia" ? `${cap(SEM[dSem(dia)])}, ${nDia(dia)} de ${MESES[nMes(dia)]}`
    : visao === "semana" ? (() => { const a = dias[0], b = dias[6]; return nMes(a) === nMes(b) ? `${nDia(a)} a ${nDia(b)} de ${MESES[nMes(b)]}` : `${nDia(a)} de ${MESES[nMes(a)]} a ${nDia(b)} de ${MESES[nMes(b)]}`; })()
    : `${cap(MESES[nMes(dia)])} de ${dia.slice(0, 4)}`;
  const periodo = visao === "mes" ? dias.filter((d) => d.slice(0, 7) === dia.slice(0, 7)) : dias;

  return (
    <main className="novo n-agenda" aria-labelledby="n-t-ag">
      <div className="n-ag-topo">
        <h1 id="n-t-ag">{titulo}</h1>
        <div className="n-ag-ctrl">
          <div className="n-seg" role="group" aria-label="Visão">
            {(["dia", "semana", "mes"] as Visao[]).map((v) => (
              <Link key={v} to={`/agenda/${v}/${dia}`} aria-current={v === visao ? "page" : undefined}>{v === "dia" ? "Dia" : v === "semana" ? "Semana" : "Mês"}</Link>
            ))}
          </div>
          <div className="n-ag-nav">
            <button type="button" className="n-b n-q" aria-label={visao === "dia" ? "Dia anterior" : visao === "semana" ? "Semana anterior" : "Mês anterior"} onClick={() => passo(-1)}><IconChevronLeft size={20} stroke={1.8} aria-hidden="true" /></button>
            <Link to={`/agenda/${visao}/${jogo.hoje}`} className="n-b">Hoje</Link>
            <button type="button" className="n-b n-q" aria-label={visao === "dia" ? "Próximo dia" : visao === "semana" ? "Próxima semana" : "Próximo mês"} onClick={() => passo(1)}><IconChevronRight size={20} stroke={1.8} aria-hidden="true" /></button>
          </div>
          <button type="button" className="n-b n-principal" aria-label="Compromisso" onClick={() => setEditor({ dia: visao === "mes" ? jogo.hoje : dia < jogo.hoje && visao === "semana" ? dias[0] : dia })}>
            <IconPlus size={20} stroke={2} aria-hidden="true" /><span>Compromisso</span>
          </button>
        </div>
      </div>
      <CaixaFrase jogo={jogo} avisar={avisar} />

      {visao === "mes" ? <Mes jogo={jogo} dias={dias} mes={dia} pc={pc} />
        : visao === "semana" && !pc ? <SemanaLista jogo={jogo} dias={dias} abrir={setEditor} />
        : <Grade jogo={jogo} dias={dias} abrir={setEditor} avisar={avisar} pc={pc} />}

      <SemHorario jogo={jogo} periodo={periodo} diaBase={visao === "dia" ? dia : jogo.hoje} abrir={setEditor} />
      {editor && <EditorCompromisso jogo={jogo} abrir={editor} fechar={() => setEditor(null)} avisar={avisar} />}
      {aviso}
    </main>
  );
}

// ---------- Item (compromisso, bloco ou bilhete) ----------
function Item({ e, abrir, estilo, compacto, medio, soNome, ...arrastar }: {
  e: ItemAg; abrir: (a: AbrirEditor) => void; estilo?: CSSProperties; compacto?: boolean; medio?: boolean;
  /** Bloco baixo na Semana do computador: só o nome (a área fica na cor, no rótulo e no editor). */
  soNome?: boolean;
  onPointerDown?: (ev: PE<HTMLElement>) => void; onPointerMove?: (ev: PE<HTMLElement>) => void; onPointerUp?: (ev: PE<HTMLElement>) => void;
}) {
  const classe = `n-ev${e.feito ? " ok" : ""}${e.tipo !== "missao" ? " so" : ""}${compacto ? " n-ev-c" : medio ? " n-ev-m" : ""}`;
  const st = { ["--c" as string]: corDaArea(e.area), ...estilo } as CSSProperties;
  const area = e.area ? NOME_AREA[e.area] : "Sem área";
  const nome = <NomeComNota titulo={e.titulo} nota={comNota(e)} />;
  const corpo = compacto
    ? <><time>{emHora(e.ini)}</time><span>{nome}{!soNome && <small> · {area}</small>}</span></>
    : <><time>{emHora(e.ini)}</time><span>{nome}</span>{!medio && <small>{area}</small>}</>;
  if (e.tipo !== "missao") return <Link to={e.para!} className={classe} style={st} aria-label={rotuloItem(e)}>{corpo}</Link>;
  return <button type="button" className={classe} style={st} aria-label={rotuloItem(e)} onClick={() => abrir({ missao: e.missao })} {...arrastar}>{corpo}</button>;
}

// ---------- Grade de horas (Dia e Semana no computador) ----------
function Grade({ jogo, dias, abrir, avisar, pc }: { jogo: Jogo; dias: Dia[]; abrir: (a: AbrirEditor) => void; avisar: ReturnType<typeof useAvisoNovo>["avisar"]; pc: boolean }) {
  const { sync } = useSessao();
  const porDia = useMemo(() => itensDosDias(jogo, dias), [jogo, dias.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const todos = [...porDia.values()].flat();
  const [h0, h1] = horasDaGrade(todos);
  // no computador, a hora encolhe até todas caberem na tela (nunca menos que 24 px)
  const janela = useRef<HTMLDivElement>(null);
  const livre = useAltura(janela, pc);
  const pxHora = livre ? Math.max(PX_HORA_MIN, (livre - 8) / (h1 - h0)) : PX_HORA;
  const altura = (h1 - h0) * pxHora;
  const y = (min: number) => ((min - h0 * 60) / 60) * pxHora;
  const alturaDe = (e: ItemAg) => Math.max(20, y(e.fim) - y(e.ini) - 2);
  const agora = agoraMin(jogo.agora);
  const colunas = useRef<HTMLDivElement>(null);
  // arrastar com o mouse: de 15 em 15 min e de dia, mantendo a duração (no toque não há arraste)
  const arr = useRef<{ e: ItemAg; x: number; y: number; col: number; moveu: boolean } | null>(null);
  const [fantasma, setFantasma] = useState<{ id: string; dMin: number; dCol: number; w: number } | null>(null);
  const deslocamento = (ev: PE<HTMLElement>) => {
    const a = arr.current!, w = (colunas.current?.getBoundingClientRect().width || 700) / dias.length;
    return { dMin: ((ev.clientY - a.y) / pxHora) * 60, dCol: Math.round((ev.clientX - a.x) / w), w };
  };
  const props = (e: ItemAg, col: number) => {
    if (!e.missao || travaDaMissao(e.missao, jogo.hoje, jogo.baus).travada) return {};
    return {
      onPointerDown: (ev: PE<HTMLElement>) => { if (ev.pointerType !== "mouse" || ev.button !== 0) return; arr.current = { e, x: ev.clientX, y: ev.clientY, col, moveu: false }; ev.currentTarget.setPointerCapture(ev.pointerId); },
      onPointerMove: (ev: PE<HTMLElement>) => {
        const a = arr.current; if (!a) return;
        if (!a.moveu && Math.hypot(ev.clientX - a.x, ev.clientY - a.y) < 5) return;
        a.moveu = true; const d = deslocamento(ev); setFantasma({ id: e.id, ...d });
      },
      onPointerUp: (ev: PE<HTMLElement>) => {
        const a = arr.current;
        if (!a) return;
        const d = deslocamento(ev);
        arr.current = null; setFantasma(null);
        if (!a.moveu || !sync || !a.e.missao) return;
        ev.preventDefault();
        const m = a.e.missao, dur = a.e.fim - a.e.ini;
        const novoDia = dias[Math.max(0, Math.min(dias.length - 1, a.col + (d.dCol || 0)))];
        const novaHora = emHora(horaArrastada(a.e.ini, d.dMin, dur));
        if (novoDia === m.data_planejada && novaHora === m.hora?.slice(0, 5)) return;
        const antes = { data_planejada: m.data_planejada, hora: m.hora };
        void sync.gravar("missoes", { id: m.id, data_planejada: novoDia, hora: novaHora });
        avisar(`${m.titulo}: ${SEM_C[dSem(novoDia)]}, ${novaHora}.`, { nome: "Desfazer", fazer: () => void sync.gravar("missoes", { id: m.id, ...antes }) });
        // o clique que vem depois do arraste não abre o editor
        const parar = (c: Event) => { c.stopPropagation(); c.preventDefault(); };
        window.addEventListener("click", parar, { capture: true, once: true });
        setTimeout(() => window.removeEventListener("click", parar, { capture: true }), 50);
      },
    };
  };
  const tocarVazio = (d: Dia, ev: React.MouseEvent<HTMLDivElement>) => {
    if (ev.target !== ev.currentTarget) return;
    const r = ev.currentTarget.getBoundingClientRect();
    const min = h0 * 60 + Math.floor(((ev.clientY - r.top) / pxHora) * 2) * 30;
    abrir({ dia: d, hora: emHora(min) });
  };
  return (
    <section className={`n-v n-grade${dias.length > 1 ? " n-grade-sem" : ""}`} aria-label={dias.length > 1 ? "Semana" : "Dia"}>
      {dias.length > 1 && (
        <div className="n-grade-cab" aria-hidden="true">
          <span />{dias.map((d) => <span key={d} className={d === jogo.hoje ? "hoje" : undefined}>{SEM_C[dSem(d)]} <b>{nDia(d)}</b></span>)}
        </div>
      )}
      <div className="n-grade-janela" ref={janela}>
      <div className="n-grade-corpo" style={{ height: altura }}>
        <div className="n-horas-col" aria-hidden="true">
          {Array.from({ length: h1 - h0 }, (_, i) => <span key={i} style={{ top: i * pxHora }}>{h0 + i}h</span>)}
        </div>
        <div className="n-colunas" ref={colunas} style={{ gridTemplateColumns: `repeat(${dias.length}, minmax(0, 1fr))` }}>
          {dias.map((d, col) => {
            const itens = dividirLargura(porDia.get(d) ?? []);
            return (
              <div key={d} className="n-col" onClick={(ev) => tocarVazio(d, ev)} role="group" aria-label={`${cap(SEM[dSem(d)])}, ${nDia(d)} de ${MESES[nMes(d)]}. Toque num horário vazio para marcar.`}>
                {Array.from({ length: h1 - h0 }, (_, i) => <i key={i} className="n-linha-h" style={{ top: i * pxHora }} aria-hidden="true" />)}
                {itens.map((e) => {
                  const f = fantasma?.id === e.id ? fantasma : null;
                  return (
                    <Item key={e.id} e={e} abrir={abrir} compacto={alturaDe(e) < 40} medio={alturaDe(e) < 64} soNome={dias.length > 1} {...props(e, col)}
                      estilo={{ top: y(e.ini) + 1, height: alturaDe(e), left: `calc(${(e.col / e.cols) * 100}% + 2px)`, width: `calc(${100 / e.cols}% - 4px)`,
                        ...(f ? { transform: `translate(${f.dCol * f.w}px, ${(Math.round(f.dMin / 15) * 15 / 60) * pxHora}px)`, zIndex: 5, opacity: .85 } : {}) }} />
                  );
                })}
                {d === jogo.hoje && agora >= h0 * 60 && agora <= h1 * 60 && <i className="n-agora-h" style={{ top: y(agora) }} aria-hidden="true" />}
              </div>
            );
          })}
        </div>
      </div>
      </div>
    </section>
  );
}

// ---------- Semana no celular: lista por dia ----------
function SemanaLista({ jogo, dias, abrir }: { jogo: Jogo; dias: Dia[]; abrir: (a: AbrirEditor) => void }) {
  const porDia = useMemo(() => itensDosDias(jogo, dias), [jogo, dias.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="n-sem-lista">
      {dias.map((d) => {
        const itens = porDia.get(d) ?? [];
        return (
          <section key={d} className={`n-v n-sem-dia${d === jogo.hoje ? " hoje" : ""}`} aria-labelledby={`n-sd-${d}`}>
            <div className="n-cab">
              <h2 id={`n-sd-${d}`}><Link to={`/agenda/dia/${d}`}>{cap(SEM[dSem(d)])}, {nDia(d)}{d === jogo.hoje && <small> · hoje</small>}</Link></h2>
              <button type="button" className="n-b n-q" aria-label={`Marcar compromisso em ${SEM[dSem(d)]}, ${nDia(d)}`} onClick={() => abrir({ dia: d })}><IconPlus size={20} stroke={1.8} aria-hidden="true" /></button>
            </div>
            {itens.length ? <div className="n-prox">{itens.map((e) => <Item key={e.id} e={e} abrir={abrir} />)}</div> : <p className="n-sub n-esq">Nada marcado.</p>}
          </section>
        );
      })}
    </div>
  );
}

// ---------- Mês ----------
function Mes({ jogo, dias, mes, pc }: { jogo: Jogo; dias: Dia[]; mes: Dia; pc: boolean }) {
  const { dados, doHoje } = useCartoes(jogo);
  const dificil = ehDiaDificil(jogo);
  const porDia = useMemo(() => itensDosDias(jogo, dias), [jogo, dias.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const pct = useMemo(() => new Map(dias.filter((d) => d <= jogo.hoje).map((d) => [d, anelDoDia(doHoje, dados, top3(jogo.missoes, d), d, dificil && d === jogo.hoje).pct])),
    [doHoje, dados, jogo.missoes, jogo.hoje, dificil, dias.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  // no computador, as semanas dividem a altura da tela; cada dia mostra os compromissos que cabem
  const grade = useRef<HTMLDivElement>(null);
  const livre = useAltura(grade, pc);
  const semanas = dias.length / 7;
  const cabem = livre ? Math.max(1, Math.floor(((livre - (semanas - 1) * 8) / semanas - 16 - 24 - 2 + 2) / 18)) : 2;
  return (
    <section className="n-v n-mes" aria-label="Mês">
      <div className="n-mes-cab" aria-hidden="true">{SEM_C.map((s) => <span key={s}>{s}</span>)}</div>
      <div className="n-mes-grade" ref={grade} style={{ ["--semanas" as string]: semanas }}>
        {dias.map((d) => {
          const fora = d.slice(0, 7) !== mes.slice(0, 7);
          const p = pct.get(d) ?? 0;
          const itens = (porDia.get(d) ?? []).filter((e) => e.tipo === "missao");
          const desc = `${nDia(d)} de ${MESES[nMes(d)]}${d <= jogo.hoje ? `, ${p}% do dia` : ""}${itens.length ? `, ${itens.length} ${itens.length === 1 ? "compromisso" : "compromissos"}` : ""}`;
          return (
            <Link key={d} to={`/agenda/dia/${d}`} className={`n-mes-dia${fora ? " fora" : ""}${d === jogo.hoje ? " hoje" : ""}`} aria-label={desc}
              style={{ ["--p" as string]: String(p / 100) }}>
              <b>{nDia(d)}</b>
              {pc ? (
                <span className="n-mes-evs">
                  {itens.slice(0, itens.length > cabem ? cabem - 1 : cabem).map((e) => <span key={e.id} className={`n-mes-ev${e.feito ? " ok" : ""}`} style={{ ["--c" as string]: corDaArea(e.area) }}>{horaCurta(e.ini)} {e.titulo}</span>)}
                  {itens.length > cabem && <small>{cabem > 1 ? `+${itens.length - cabem + 1}` : `${itens.length} compromissos`}</small>}
                </span>
              ) : (
                <span className="n-mes-pts" aria-hidden="true">{itens.slice(0, 4).map((e) => <i key={e.id} style={{ background: corDaArea(e.area) }} />)}</span>
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

// ---------- Sem horário ----------
function SemHorario({ jogo, periodo, diaBase, abrir }: { jogo: Jogo; periodo: Dia[]; diaBase: Dia; abrir: (a: AbrirEditor) => void }) {
  const set = new Set(periodo);
  const missoes = jogo.missoes as MissaoAg[];
  const doPeriodo = missoes.filter((m) => m.status === "aberta" && !m.hora && m.data_planejada && set.has(m.data_planejada))
    .sort((a, b) => a.data_planejada!.localeCompare(b.data_planejada!));
  const semDia = missoes.filter((m) => m.status === "aberta" && !m.data_planejada);
  const definir = (m: MissaoAg) => {
    const d = (m.data_planejada && m.data_planejada >= jogo.hoje ? m.data_planejada : diaBase < jogo.hoje ? jogo.hoje : diaBase) as Dia;
    const ocupados = (itensDosDias(jogo, [d]).get(d) ?? []).filter((e) => e.tipo === "missao");
    abrir({ missao: m, dia: d, hora: proximoHorarioLivre(ocupados, d, jogo.hoje, agoraMin(jogo.agora)) });
  };
  const linha = (m: MissaoAg, sub?: string) => (
    <li key={m.id} className="n-sh-item">
      <span className="n-sh-cor" style={{ background: corDaArea(m.area) }} aria-hidden="true" />
      <Link to={`/missoes/${m.id}`}><b>{m.titulo}</b><small>{[m.area ? NOME_AREA[m.area] : "Sem área", sub].filter(Boolean).join(" · ")}</small></Link>
      <button type="button" className="n-b n-definir" aria-label={`Definir horário de ${m.titulo}`} title="Definir horário" onClick={() => definir(m)}><IconClockPlus size={20} stroke={1.8} aria-hidden="true" /><span>Definir horário</span></button>
    </li>
  );
  if (!doPeriodo.length && !semDia.length) return null;
  return (
    <section className="n-v n-sem-horario" aria-labelledby="n-t-sh">
      <div className="n-cab"><h2 id="n-t-sh">Sem horário</h2><span>{doPeriodo.length + semDia.length}</span></div>
      {doPeriodo.length > 0 && <ul>{doPeriodo.map((m) => linha(m, `${SEM_C[dSem(m.data_planejada!)]}, ${nDia(m.data_planejada!)}`))}</ul>}
      {semDia.length > 0 && (
        <>
          <h3 className="n-sh-sub">Sem dia</h3>
          <ul>{semDia.slice(0, 20).map((m) => linha(m))}</ul>
          {semDia.length > 20 && <Link to="/missoes" className="n-link">Ver todas ({semDia.length})</Link>}
        </>
      )}
    </section>
  );
}
