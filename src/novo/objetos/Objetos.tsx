// Os três objetos do Hoje novo: copo (Água), lua (Sono) e tênis (Treino).
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { IconArrowRight, IconCheck, IconMinus } from "@tabler/icons-react";
import { animacoesLigadas } from "../../app/tema";
import { horasDoSono } from "../../jogo";
import { passoDoCopo, pintarCopo, type EstadoCopo } from "./copo";
import { A0, A1, HORAS_MAX, anguloDasHoras, arco, pintarLua, polar } from "./lua";

const lim = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** O número do cartão: o valor em 28 e o complemento em 13 ao lado. */
export function Numero({ valor, comp, className = "" }: { valor: ReactNode; comp?: ReactNode; className?: string }) {
  return <p className={`n-num ${className}`}><b>{valor}</b>{comp != null && <span>{comp}</span>}</p>;
}

/** Cartão do Hoje (30/12): título, o número, o objeto e o botão no pé. */
function Carta({ id, titulo, para, valor, comp, children, className = "", info }: { id: string; titulo: string; para: string; valor?: ReactNode; comp?: ReactNode; children: ReactNode; className?: string; info?: ReactNode }) {
  return (
    <section className={`n-v n-carta ${className}`} aria-labelledby={id}>
      <div className="n-tl"><h2 id={id} className="n-carta-t"><Link to={para}>{titulo}</Link></h2>{info}</div>
      {valor != null && <Numero valor={valor} comp={comp} />}
      {children}
    </section>
  );
}

// ---------- Copo ----------

export function CartaAgua({ para, quantidade, meta, mais, menos, info }: { info?: ReactNode; para: string; quantidade: number; meta: number; mais: () => void; menos: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const alvo = meta > 0 ? quantidade / meta : 0;
  const copo = useRef<EstadoCopo>({ nivel: alvo, vel: 0, onda: 0, jato: 0, t: 0 });
  const rodando = useRef(false);
  const alvoRef = useRef(alvo);
  alvoRef.current = alvo;

  const laco = () => {
    let ult = performance.now();
    const passo = (ts: number) => {
      const dt = Math.min(.04, (ts - ult) / 1000 || .016); ult = ts;
      const segue = passoDoCopo(copo.current, alvoRef.current, dt);
      if (ref.current) pintarCopo(ref.current, copo.current);
      if (segue) requestAnimationFrame(passo); else rodando.current = false;
    };
    requestAnimationFrame(passo);
  };
  const mexer = (forca: number) => {
    if (!animacoesLigadas()) { copo.current.nivel = alvoRef.current; if (ref.current) pintarCopo(ref.current, copo.current); return; }
    copo.current.onda = Math.min(1, copo.current.onda + forca);
    if (!rodando.current) { rodando.current = true; laco(); }
  };
  // o nível muda (aqui ou no outro aparelho): o copo reage; parado, não gasta bateria
  useEffect(() => { mexer(alvo > copo.current.nivel ? .85 : .4); }, [alvo]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    pintarCopo(c, copo.current);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => pintarCopo(c, copo.current)) : null;
    ro?.observe(c);
    return () => ro?.disconnect();
  }, []);
  return (
    <Carta id="n-t-agua" titulo="Água" para={para} valor={quantidade} comp={`de ${meta} ${meta === 1 ? "copo" : "copos"}`} className="n-agua" info={info}>
      <div className="n-palco" onClick={() => mexer(.6)}><canvas ref={ref} aria-hidden="true" /></div>
      <div className="n-lin">
        <button type="button" className="n-b n-q" aria-label="Tirar 1 copo" disabled={quantidade <= 0} onClick={menos}><IconMinus size={20} stroke={1.8} aria-hidden="true" /></button>
        <button type="button" className="n-b" onClick={mais}>+ 1 copo</button>
      </div>
    </Carta>
  );
}

// ---------- Lua ----------

export function CartaSono({ para, minutos, metaMin, deitou, acordou, soltar, gravarHoras, info }: { info?: ReactNode;
  para: string; minutos: number; metaMin: number; deitou: string | null; acordou: string;
  soltar: (min: number) => void; gravarHoras: (deitou: string, acordou: string) => void;
}) {
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [campos, setCampos] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const min = arrastando ?? minutos;
  const horas = min / 60;
  const fracao = metaMin > 0 ? min / metaMin : 0;

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const f = () => pintarLua(c, fracao);
    f();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(f) : null;
    ro?.observe(c);
    return () => ro?.disconnect();
  }, [fracao]);

  const doPonteiro = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect(), z = Math.min(r.width / 200, r.height / 170);
    const x = (e.clientX - r.left - r.width / 2) / z, y = (e.clientY - r.top - r.height / 2) / z - 12;
    const h = (lim(Math.atan2(x, -y), A0, A1) - A0) / (A1 - A0) * HORAS_MAX;
    return Math.round(h * 4) * 15; // passos de 15 min
  };
  const a = anguloDasHoras(horas), p = polar(a);
  const texto = min <= 0 ? "Registre a sua noite." : min >= metaMin ? "Boa noite de sono." : min >= metaMin - 60 ? "Quase na meta." : "Noite curta. Vá com calma.";
  const salvar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const d = String(f.get("deitou") || ""), ac = String(f.get("acordou") || "");
    if (d && ac) { gravarHoras(d, ac); setCampos(false); }
  };
  return (
    <Carta id="n-t-sono" titulo="Sono" para={para} valor={horasDoSono(min)} comp={`de ${horasDoSono(metaMin)}`} className="n-sono" info={info}>
      <div className="n-palco">
        <canvas ref={canvas} aria-hidden="true" />
        <svg ref={svg} viewBox="0 0 200 170">
          <path d={arco(A0, A1)} fill="none" stroke="#fff" strokeOpacity=".24" strokeWidth="5" strokeLinecap="round" />
          <path d={arco(A0, Math.max(a, A0 + .01))} fill="none" stroke="#A9A6FF" strokeWidth="5" strokeLinecap="round" />
          <g className="n-bolinha" role="slider" tabIndex={0} aria-label="Horas de sono" aria-valuemin={0} aria-valuemax={HORAS_MAX * 60}
            aria-valuenow={min} aria-valuetext={horasDoSono(min)} transform={`translate(${p[0]} ${p[1]})`}
            onPointerDown={(e) => { (e.currentTarget as Element).setPointerCapture(e.pointerId); setArrastando(doPonteiro(e)); e.preventDefault(); }}
            onPointerMove={(e) => { if (arrastando != null) setArrastando(doPonteiro(e)); }}
            onPointerUp={() => { if (arrastando != null) { soltar(arrastando); setArrastando(null); } }}
            onPointerCancel={() => setArrastando(null)}
            onKeyDown={(e) => {
              const d = ({ ArrowUp: 15, ArrowRight: 15, ArrowDown: -15, ArrowLeft: -15 } as Record<string, number>)[e.key];
              if (d) { e.preventDefault(); setArrastando(lim((arrastando ?? minutos) + d, 0, HORAS_MAX * 60)); }
            }}
            onKeyUp={() => { if (arrastando != null) { soltar(arrastando); setArrastando(null); } }}
            onBlur={() => { if (arrastando != null) { soltar(arrastando); setArrastando(null); } }}>
            <circle r="22" fill="transparent" /><circle r="9.5" fill="#fff" />
          </g>
        </svg>
      </div>
      {campos ? (
        <form className="n-horas" onSubmit={salvar}>
          <label>Deitei<input type="time" name="deitou" defaultValue={deitou ?? ""} step={300} required /></label>
          <label>Acordei<input type="time" name="acordou" defaultValue={acordou} step={300} required /></label>
          <button type="submit" className="n-b">Salvar</button>
        </form>
      ) : (
        <>
          <p className="n-sub">{texto}</p>
          <button type="button" className="n-b n-pe-b" onClick={() => setCampos(true)} aria-label={`Ajustar horas. ${min > 0 ? `${horasDoSono(min)} de sono` : "Sem registro"}; mudar as horas de deitar e acordar`}>Ajustar horas</button>
        </>
      )}
    </Carta>
  );
}

// ---------- Tênis ----------

export function CartaTreino({ para, titulo, texto, semana, feito, mudar, info }: { info?: ReactNode; para: string; titulo: string; texto: string; semana: number | null; feito: boolean; mudar: (f: boolean) => void }) {
  const trilho = useRef<HTMLButtonElement>(null);
  const [p, setP] = useState<number | null>(null);
  const x0 = useRef<number | null>(null);
  const moveu = useRef(false);
  const [passo, setPasso] = useState(0);
  const concluir = (f: boolean) => { if (f) setPasso((n) => n + 1); mudar(f); };
  return (
    <Carta id="n-t-treino" titulo={titulo} para={para} valor={semana ?? undefined} comp="na semana" className={`n-treino${passo ? " n-deu-passo" : ""}`} info={info}>
      <div className="n-palco"><Tenis key={passo} /></div>
      <p className="n-val-treino">{texto}</p>
      <button ref={trilho} type="button" className={`n-trilho${p == null ? " solto" : ""}`} aria-pressed={feito}
        style={{ ["--p" as string]: p ?? (feito ? 1 : 0) }}
        onPointerDown={(e) => { if (feito) return; x0.current = e.clientX; moveu.current = false; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => {
          if (x0.current == null) return;
          const w = e.currentTarget.getBoundingClientRect().width;
          if (Math.abs(e.clientX - x0.current) > 6) moveu.current = true;
          setP(lim((e.clientX - x0.current) / (w * .8), 0, 1));
        }}
        onPointerUp={() => {
          if (x0.current == null) return;
          x0.current = null;
          if (moveu.current && (p ?? 0) > .7) concluir(true);
          setP(null);
        }}
        onPointerCancel={() => { x0.current = null; setP(null); }}
        onClick={() => { if (moveu.current) { moveu.current = false; return; } concluir(!feito); }}>
        <i /><span>{feito ? `Feito · ${texto}` : <>Deslize<span className="n-so-pc-inline">{"\u00a0"}ao concluir</span></>}</span>
        <u aria-hidden="true">{feito ? <IconCheck size={20} stroke={2.4} /> : <IconArrowRight size={20} stroke={2.2} />}</u>
      </button>
    </Carta>
  );
}

/** O tênis do Treino: imagem do estúdio (public/objetos/tenis.webp), com as cores fixas em todos os temas. */
function Tenis() {
  return (
    <svg viewBox="0 0 260 170" className="n-tenis" aria-hidden="true">
      <defs><radialGradient id="n-ts"><stop stopColor="#000" stopOpacity=".55" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient></defs>
      <ellipse cx="130" cy="143" rx="112" ry="10" fill="url(#n-ts)" />
      <image className="n-tenis-corpo" href={`${import.meta.env.BASE_URL}objetos/tenis.webp`} x="11" y="28" width="238" height="117" />
    </svg>
  );
}
