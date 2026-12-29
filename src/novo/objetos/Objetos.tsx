// Os três objetos do Hoje novo: copo (Água), lua (Sono) e tênis (Treino).
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { IconArrowRight, IconCheck, IconMinus } from "@tabler/icons-react";
import { animacoesLigadas } from "../../app/tema";
import { horasDoSono } from "../../jogo";
import { passoDoCopo, pintarCopo, type EstadoCopo } from "./copo";
import { A0, A1, HORAS_MAX, anguloDasHoras, arco, pintarLua, polar } from "./lua";

const lim = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function Carta({ id, titulo, para, lado, children, className = "" }: { id: string; titulo: string; para: string; lado?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`n-v n-carta ${className}`} aria-labelledby={id}>
      <div className="n-cab"><h2 id={id}><Link to={para}>{titulo}</Link></h2>{lado != null && <span>{lado}</span>}</div>
      {children}
    </section>
  );
}

// ---------- Copo ----------

export function CartaAgua({ para, quantidade, meta, mais, menos }: { para: string; quantidade: number; meta: number; mais: () => void; menos: () => void }) {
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
    <Carta id="n-t-agua" titulo="Água" para={para} lado={`${quantidade} de ${meta}`} className="n-agua">
      <div className="n-palco" onClick={() => mexer(.6)}><canvas ref={ref} aria-hidden="true" /></div>
      <div className="n-lin">
        <button type="button" className="n-b n-q" aria-label="Tirar 1 copo" disabled={quantidade <= 0} onClick={menos}><IconMinus size={20} stroke={1.8} aria-hidden="true" /></button>
        <button type="button" className="n-b" onClick={mais}>+ 1 copo</button>
      </div>
    </Carta>
  );
}

// ---------- Lua ----------

export function CartaSono({ para, minutos, metaMin, deitou, acordou, soltar, gravarHoras }: {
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
    <Carta id="n-t-sono" titulo="Sono" para={para} lado={`meta ${horasDoSono(metaMin)}`} className="n-sono">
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
          <button type="button" className="n-val" onClick={() => setCampos(true)} aria-label={`${horasDoSono(min)} de sono. Mudar as horas de deitar e acordar`}>{horasDoSono(min)}</button>
          <p className="n-sub">{texto}</p>
        </>
      )}
    </Carta>
  );
}

// ---------- Tênis ----------

export function CartaTreino({ para, titulo, texto, semana, feito, mudar }: { para: string; titulo: string; texto: string; semana: string | null; feito: boolean; mudar: (f: boolean) => void }) {
  const trilho = useRef<HTMLButtonElement>(null);
  const [p, setP] = useState<number | null>(null);
  const x0 = useRef<number | null>(null);
  const moveu = useRef(false);
  const [passo, setPasso] = useState(0);
  const concluir = (f: boolean) => { if (f) setPasso((n) => n + 1); mudar(f); };
  return (
    <Carta id="n-t-treino" titulo={titulo} para={para} lado={semana} className={`n-treino${passo ? " n-deu-passo" : ""}`}>
      <div className="n-palco"><Tenis key={passo} /></div>
      <p className="n-val n-val-treino">{texto}</p>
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
        <i /><span>{feito ? "Feito" : <>Deslize<span className="n-so-pc-inline">{"\u00a0"}ao concluir</span></>}</span>
        <u aria-hidden="true">{feito ? <IconCheck size={20} stroke={2.4} /> : <IconArrowRight size={20} stroke={2.2} />}</u>
      </button>
    </Carta>
  );
}

/** O tênis do protótipo (provisório até existir public/objetos/tenis.webp). */
function Tenis() {
  return (
    <svg viewBox="0 0 260 170" className="n-tenis" aria-hidden="true">
      <defs>
        <linearGradient id="n-t1" x1="0" y1="0" x2=".3" y2="1"><stop stopColor="#fff" /><stop offset=".55" stopColor="#dcdbe2" /><stop offset="1" stopColor="#9c9aa8" /></linearGradient>
        <linearGradient id="n-t2" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fdfcff" /><stop offset=".5" stopColor="#d9d6e0" /><stop offset="1" stopColor="#8f8a9b" /></linearGradient>
        <linearGradient id="n-t3" x1="0" x2="1"><stop stopColor="var(--acc)" /><stop offset="1" stopColor="var(--acc2)" /></linearGradient>
        <linearGradient id="n-t4" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#3a3444" /><stop offset="1" stopColor="#6f6a7a" /></linearGradient>
        <pattern id="n-tm" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><circle cx="1.6" cy="1.6" r=".85" fill="#6d6a7a" fillOpacity=".42" /></pattern>
        <radialGradient id="n-ts"><stop stopColor="#000" stopOpacity=".55" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="130" cy="146" rx="112" ry="11" fill="url(#n-ts)" />
      <g className="n-tenis-corpo">
        <path d="M34 60C32 48 38 40 47 41C54 42 58 49 66 53C80 60 96 52 104 40C109 33 118 32 124 38L160 70C176 82 204 84 224 93C238 99 243 108 240 116L36 118C28 104 36 82 34 60Z" fill="url(#n-t1)" />
        <path d="M118 74L160 70C176 82 204 84 224 93C238 99 243 108 240 116L96 117C98 98 106 84 118 74Z" fill="url(#n-tm)" />
        <path d="M47 41C54 42 58 49 66 53C80 60 96 52 104 40C100 54 90 66 74 66C60 66 50 56 47 41Z" fill="url(#n-t4)" />
        <path d="M34 60C36 78 30 98 34 116L66 117C56 100 52 78 47 46C38 44 33 50 34 60Z" fill="#c9c6d2" />
        <path d="M38 66C40 82 36 98 39 114" stroke="#fff" strokeOpacity=".7" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M70 117C84 98 92 82 116 66L126 74C108 86 100 100 92 117Z" fill="url(#n-t3)" />
        <path d="M98 117C108 100 114 90 130 78L137 84C124 93 118 104 112 117Z" fill="url(#n-t3)" opacity=".75" />
        <path d="M204 86C228 92 244 102 240 116L214 117C218 104 214 94 204 86Z" fill="#edebf2" />
        <g stroke="#fff" strokeWidth="4.6" strokeLinecap="round"><path d="M108 50l22-7M118 59l23-7M128 68l23-7M139 77l23-6" /></g>
        <g stroke="#8d8999" strokeWidth="1" strokeOpacity=".6"><path d="M108 53l22-7M118 62l23-7M128 71l23-7M139 80l23-6" /></g>
        <path d="M22 112C30 106 44 112 60 112C110 114 170 106 214 108C232 108 250 106 250 116C250 128 236 138 216 140C150 144 90 142 46 140C26 138 12 126 22 112Z" fill="url(#n-t2)" />
        <path d="M26 121C80 130 180 126 246 118" stroke="#fff" strokeOpacity=".85" strokeWidth="2.4" fill="none" />
        <path d="M32 131C90 137 170 136 232 128" stroke="#7f7a8b" strokeOpacity=".5" strokeWidth="1.6" fill="none" />
        <path d="M46 140C90 142 150 144 216 140L210 145C160 148 90 147 54 144Z" fill="#4b4557" />
        <path d="M24 114C20 120 22 128 30 132L44 128C36 124 34 118 36 112Z" fill="url(#n-t3)" />
      </g>
    </svg>
  );
}
