// Novo Cerne, Etapa 3: Vida. Roda com as 8 áreas; a nota é do Lucas, de 1 a 10, uma vez por
// mês. Tocar ou arrastar do centro para a borda, setas do teclado ou "−" e "+" na lista.
import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { IconChevronLeft, IconChevronRight, IconMinus, IconPlus } from "@tabler/icons-react";
import { useSessao } from "../../app/sessao";
import type { Jogo } from "../../app/dados";
import { avaliarArea, missaoNaArea } from "../../app/acoes";
import {
  AREAS, conclusaoDaVida, mesAnteriorAvaliado, mesesAvaliados, mudancaDaArea, notaDoMes, notasDoMes, notaValida, somarDias,
  type Area, type Dia,
} from "../../jogo";
import { NOME_AREA, nomeDoMes } from "../../ui/textos";
import { COR_AREA, ICONE_AREA } from "../areas";
import { useAvisoNovo } from "../Aviso";

/** Sem nota ainda, o primeiro "−" ou "+" (ou seta) começa no meio da escala. */
const MEIO = 5;
const CURTO: Partial<Record<Area, string>> = { conhecimento: "Conhecim." };
// geometria da roda (viewBox 400 × 400)
const C = 200, R = 122, R0 = 44, PASSO = 360 / AREAS.length;
const raio = (n: number) => R0 + ((R - R0) * n) / 10;
const ponto = (ang: number, r: number) => { const a = ((ang - 90) * Math.PI) / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)] as const; };
function fatia(i: number, r: number, r0 = R0) {
  const a0 = i * PASSO + 1.2, a1 = (i + 1) * PASSO - 1.2;
  const [x0, y0] = ponto(a0, r), [x1, y1] = ponto(a1, r), [x2, y2] = ponto(a1, r0), [x3, y3] = ponto(a0, r0);
  return `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 0 0 ${x3} ${y3}Z`;
}
function arco(i: number, r: number) {
  const a0 = i * PASSO + 4, a1 = (i + 1) * PASSO - 4;
  const [x0, y0] = ponto(a0, r), [x1, y1] = ponto(a1, r);
  return `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}`;
}

export default function Vida({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const { avisar, el: aviso } = useAvisoNovo();
  const mesAtual: Dia = `${jogo.hoje.slice(0, 7)}-01`;
  const meses = useMemo(() => { const m = mesesAvaliados(jogo.avaliacoesVida, jogo.hoje); return m[0] === mesAtual ? m : [mesAtual, ...m]; }, [jogo.avaliacoesVida, jogo.hoje, mesAtual]);
  const [qual, setQual] = useState(0);
  const mes = meses[Math.min(qual, meses.length - 1)];
  const editavel = mes === mesAtual;
  const [arraste, setArraste] = useState<{ area: Area; nota: number } | null>(null);
  const salvas = useMemo(() => notasDoMes(jogo.avaliacoesVida, mes), [jogo.avaliacoesVida, mes]);
  const notas = arraste ? { ...salvas, [arraste.area]: arraste.nota } : salvas;
  const anteriorMes = mesAnteriorAvaliado(jogo.avaliacoesVida, mes);
  const anteriores = useMemo(() => (anteriorMes ? notasDoMes(jogo.avaliacoesVida, anteriorMes) : {}), [jogo.avaliacoesVida, anteriorMes]);
  const avaliadas = AREAS.filter((a) => notas[a] != null).length;
  const nota = notaDoMes(notas);
  const conclusao = conclusaoDaVida(salvas, anteriores);

  const dar = (area: Area, n: number) => { if (editavel && sync) void avaliarArea(sync, mes, area, notaValida(n), jogo.hoje); };

  // tocar ou arrastar: o ângulo escolhe a área; a distância do centro, a nota
  const svg = useRef<SVGSVGElement>(null);
  const ler = (e: PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 400 - C, y = ((e.clientY - r.top) / r.height) * 400 - C;
    const ang = ((Math.atan2(y, x) * 180) / Math.PI + 90 + 360) % 360;
    const dist = Math.hypot(x, y);
    // só conta o toque sobre a roda: canto e centro não dão nota
    return { ang, nota: notaValida(((dist - R0) / (R - R0)) * 10 + 0.5), naRoda: dist >= R0 - 4 && dist <= R + 8 };
  };
  const tocar = (e: PointerEvent) => {
    if (!editavel || e.button > 0) return;
    const { ang, nota, naRoda } = ler(e);
    if (!naRoda) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    setArraste({ area: AREAS[Math.floor(ang / PASSO) % AREAS.length], nota });
  };
  const mover = (e: PointerEvent) => { if (arraste) setArraste({ area: arraste.area, nota: ler(e).nota }); };
  const soltar = () => { if (arraste) { dar(arraste.area, arraste.nota); setArraste(null); } };
  const teclas = (area: Area) => (e: KeyboardEvent) => {
    const n = notas[area], mapa: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 2, PageDown: -2 };
    if (e.key in mapa) { e.preventDefault(); dar(area, n == null ? MEIO : n + mapa[e.key]); }
    else if (e.key === "Home") { e.preventDefault(); dar(area, 1); }
    else if (e.key === "End") { e.preventDefault(); dar(area, 10); }
  };

  return (
    <main className="n-clara n-vida" aria-label="Vida">
      <header className="n-solto">
        <p className="n-solto-num">
          <b className="n-vida-nota">{nota ?? `${avaliadas}/${AREAS.length}`}</b>
          <span>{nota != null ? `nota de vida · ${nomeDoMes(mes)}` : "áreas avaliadas"}</span>
        </p>
        <h1>Como está cada área?</h1>
      </header>
      <section className="n-v n-roda-box" aria-labelledby="n-t-roda">
        <div className="n-cab">
          <h2 id="n-t-roda">{editavel ? "Minha vida" : `Minha vida em ${nomeDoMes(mes)}`}</h2>
          <span className="n-vida-meses">
            <button type="button" className="n-b n-q" aria-label="Mês anterior" disabled={qual >= meses.length - 1} onClick={() => setQual(qual + 1)}><IconChevronLeft size={18} stroke={1.8} aria-hidden="true" /></button>
            <span aria-live="polite">{nomeDoMes(mes)}{mes.slice(0, 4) !== jogo.hoje.slice(0, 4) ? ` ${mes.slice(0, 4)}` : ""}</span>
            <button type="button" className="n-b n-q" aria-label="Mês seguinte" disabled={qual === 0} onClick={() => setQual(qual - 1)}><IconChevronRight size={18} stroke={1.8} aria-hidden="true" /></button>
          </span>
        </div>
        <p className="n-vida-leg">{anteriorMes ? `pontilhado: ${nomeDoMes(anteriorMes)}` : "sem avaliação anterior"}{editavel ? "" : " · só para ver"}</p>
        <div className="n-roda">
          <svg ref={svg} viewBox="0 0 400 400" className={editavel ? "n-roda-viva" : undefined} onPointerDown={tocar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={() => setArraste(null)}>
            <circle cx={C} cy={C} r={R + 8} className="n-roda-aro" />
            {AREAS.map((a, i) => {
              const n = notas[a], p = anteriores[a];
              const [lx, ly] = ponto((i + 0.5) * PASSO, R + 50);
              const Icone = ICONE_AREA[a];
              return (
                <g key={a}>
                  <path d={fatia(i, R)} className="n-fatia-fundo" />
                  {n != null && <path d={fatia(i, R)} className="n-fatia" style={{ fill: COR_AREA[a], transform: `scale(${raio(n) / R})` }} />}
                  {p != null && <path d={arco(i, raio(p))} className="n-fatia-antes" />}
                  <g transform={`translate(${lx} ${ly})`} className="n-roda-rot" aria-hidden="true">
                    <Icone x={-10} y={-24} size={20} stroke={1.8} />
                    <text y={14} textAnchor="middle">{CURTO[a] ?? NOME_AREA[a]}</text>
                  </g>
                  <path d={fatia(i, R)} className="n-fatia-alvo" role="slider" tabIndex={editavel ? 0 : -1}
                    aria-label={NOME_AREA[a]} aria-valuemin={1} aria-valuemax={10} aria-valuenow={n ?? undefined}
                    aria-valuetext={n != null ? `${n} de 10` : "sem nota"} aria-readonly={!editavel || undefined} onKeyDown={teclas(a)} />
                </g>
              );
            })}
            <circle cx={C} cy={C} r={R0 - 4} className="n-roda-centro" />
            <text x={C} y={C + 4} textAnchor="middle" className="n-roda-num" aria-hidden="true">{nota != null ? nota : `${avaliadas}/${AREAS.length}`}</text>
            <text x={C} y={C + 24} textAnchor="middle" className="n-roda-leg" aria-hidden="true">{nota != null ? "nota de vida" : "avaliadas"}</text>
          </svg>
        </div>
      </section>

      <section className="n-v n-notas" aria-labelledby="n-t-notas">
        <div className="n-cab"><h2 id="n-t-notas">Notas de 1 a 10</h2><span>{avaliadas} de {AREAS.length}</span></div>
        <ul>
          {AREAS.map((a) => {
            const n = notas[a], Icone = ICONE_AREA[a], muda = mudancaDaArea(n, anteriores[a]);
            return (
              <li key={a}>
                <span className="n-area-ico" style={{ background: COR_AREA[a] }}><Icone size={20} stroke={1.8} aria-hidden="true" /></span>
                <span className="n-nota-nome"><b>{NOME_AREA[a]}</b>{muda && <small>{muda}</small>}</span>
                <button type="button" className="n-b n-q" aria-label={`Diminuir ${NOME_AREA[a]}`} disabled={!editavel || n === 1} onClick={() => dar(a, n == null ? MEIO : n - 1)}><IconMinus size={18} stroke={1.8} aria-hidden="true" /></button>
                <span className="n-nota-val" aria-label={n != null ? `${NOME_AREA[a]}: ${n}` : `${NOME_AREA[a]}: sem nota`}>{n ?? "–"}</span>
                <button type="button" className="n-b n-q" aria-label={`Aumentar ${NOME_AREA[a]}`} disabled={!editavel || n === 10} onClick={() => dar(a, n == null ? MEIO : n + 1)}><IconPlus size={18} stroke={1.8} aria-hidden="true" /></button>
              </li>
            );
          })}
        </ul>
        {editavel && <Conclusao conclusao={conclusao} anteriores={anteriores} salvas={salvas} criar={async (titulo, area) => {
          const id = sync && await missaoNaArea(sync, titulo, area, somarDias(jogo.hoje, 1));
          if (id) avisar(`Missão criada para amanhã, em ${NOME_AREA[area]}.`);
          return !!id;
        }} />}
        {!editavel && <p className="n-vida-fim">{nota != null ? `Nota de vida em ${nomeDoMes(mes)}: ${nota}.` : `${avaliadas} de ${AREAS.length} áreas avaliadas em ${nomeDoMes(mes)}.`}</p>}
      </section>
      {aviso}
    </main>
  );
}

function Conclusao({ conclusao, anteriores, salvas, criar }: {
  conclusao: ReturnType<typeof conclusaoDaVida>; anteriores: Partial<Record<Area, number>>; salvas: Partial<Record<Area, number>>;
  criar: (titulo: string, area: Area) => Promise<boolean>;
}) {
  const [aberto, setAberto] = useState(false);
  const [titulo, setTitulo] = useState("");
  if (conclusao.tipo !== "caiu") return <p className="n-vida-fim">{conclusao.frase}</p>;
  const a = conclusao.area, queda = anteriores[a]! - salvas[a]!;
  return (
    <div className="n-vida-fim">
      <p><b>{NOME_AREA[a]}</b> caiu {queda} desde a última avaliação. {conclusao.frase}</p>
      {aberto ? (
        <form className="n-frase" onSubmit={async (e) => { e.preventDefault(); if (await criar(titulo, a)) { setTitulo(""); setAberto(false); } }}>
          <label className="so-leitor" htmlFor="n-missao-area">Missão em {NOME_AREA[a]}</label>
          <input id="n-missao-area" autoFocus value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder={`Missão em ${NOME_AREA[a]}`} />
          <button type="submit" className="n-b n-principal" disabled={!titulo.trim()}>Criar</button>
        </form>
      ) : (
        <button type="button" className="n-b n-principal" onClick={() => setAberto(true)}>Criar missão</button>
      )}
    </div>
  );
}
