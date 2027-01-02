// Componentes do jogo: medidor do dia, grade de consistência, deslizar, anel e explicação de termo.
import { useEffect, useRef, useState, type PointerEvent as PE } from "react";
import { useModoJogo } from "../app/modoJogo";
import { IconArrowRight, IconCheck } from "@tabler/icons-react";

export const reduzir = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.reduzir === "sim");

/** Medidor do dia: meia-lua de 41 tracinhos, do 0 ao teto de 40. */
export function Medidor({ xp, teto = 40 }: { xp: number; teto?: number }) {
  const [aceso, setAceso] = useState(() => (reduzir() ? xp : 0));
  useEffect(() => {
    if (reduzir()) return setAceso(xp);
    if (aceso === xp) return;
    const t = setTimeout(() => setAceso((a) => a + (xp > a ? 1 : -1)), 12);
    return () => clearTimeout(t);
  }, [xp, aceso]);
  const cx = 150, cy = 150;
  const ticks = Array.from({ length: teto + 1 }, (_, i) => {
    const ang = Math.PI - (i / teto) * Math.PI;
    const longo = i % 10 === 0;
    const r1 = longo ? 104 : 110, r2 = 122;
    const cos = Math.cos(ang), sin = Math.sin(ang);
    return { i, x1: cx + r1 * cos, y1: cy - r1 * sin, x2: cx + r2 * cos, y2: cy - r2 * sin, longo };
  });
  return (
    <div className="medidor" role="img" aria-label={`XP de hoje: ${xp} de ${teto}`}>
      <svg width="300" height="178" viewBox="0 0 300 178" aria-hidden="true">
        {ticks.map((t) => (
          <line key={t.i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} strokeWidth={t.longo ? 4 : 3} strokeLinecap="round"
            style={{ stroke: t.i > 0 && t.i <= aceso ? "var(--acc)" : "rgba(255,255,255,.16)",
              filter: t.i > 0 && t.i <= aceso ? "drop-shadow(0 0 4px var(--acc))" : undefined, transition: "stroke .35s ease" }} />
        ))}
      </svg>
      <span className="rotulo-med" style={{ left: "calc(50% - 96.2px)", top: 53.8 }}>ok</span>
      <span className="rotulo-med" style={{ left: "50%", top: 14 }}>bom</span>
      <span className="rotulo-med" style={{ left: "calc(50% + 96.2px)", top: 53.8 }}>ótimo</span>
      <span className="rotulo-med" style={{ left: "calc(50% - 122px)", top: 167 }}>0</span>
      <span className="rotulo-med" style={{ left: "calc(50% + 122px)", top: 167 }}>teto {teto}</span>
      <div className="centro">
        <span className="dot">{xp}</span>
        <span className="apoio">XP hoje</span>
      </div>
    </div>
  );
}

export type EstadoQuadrado = "vencido" | "nao" | "futuro" | "hoje";

/** Grade semanas × 7: colunas são semanas (12 por padrão), linhas de domingo a sábado. */
export function GradeConsistencia({ semanas, leves }: { semanas: EstadoQuadrado[][]; leves: number[] }) {
  const [acesos, setAcesos] = useState(() => (reduzir() ? Infinity : 0));
  const ordem: Array<[number, number]> = [];
  semanas.forEach((s, c) => s.forEach((e, l) => e === "vencido" && ordem.push([c, l])));
  useEffect(() => {
    if (reduzir() || acesos >= ordem.length) return;
    const t = setTimeout(() => setAcesos((n) => n + 1), 40);
    return () => clearTimeout(t);
  }, [acesos, ordem.length]);
  const indice = new Map(ordem.map(([c, l], i) => [`${c}-${l}`, i]));
  const vencidos = ordem.length;
  return (
    <div className="grade" role="img" aria-label={`Consistência da temporada: ${vencidos} dias vencidos em ${semanas.length} semanas`}
      style={{ gridTemplateColumns: `repeat(${semanas.length}, minmax(0, 1fr))`, gap: semanas.length > 16 ? 3 : undefined }}>
      {Array.from({ length: 7 }, (_, l) =>
        semanas.map((s, c) => {
          let e = s[l];
          if (e === "vencido" && (indice.get(`${c}-${l}`) ?? 0) >= acesos) e = "nao";
          const leve = leves.includes(c + 1) && (e === "futuro");
          return <span key={`${c}-${l}`} className={[e === "futuro" ? "" : e, leve ? "leve" : ""].join(" ").trim() || undefined} />;
        }),
      )}
    </div>
  );
}

/** Deslizar para concluir: arraste, toque ou teclado; tocar de novo desfaz. */
export function Deslizar({ feito, onMudar, texto, textoFeito = "Missão feita. Boa!", desabilitado }: {
  feito: boolean; onMudar: (feito: boolean) => void; texto: string; textoFeito?: string; desabilitado?: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const arraste = useRef<{ x: number; largura: number; moveu: boolean } | null>(null);
  const [desloc, setDesloc] = useState<number | null>(null);

  const inicio = (e: PE<HTMLButtonElement>) => {
    if (feito || desabilitado || !ref.current) return;
    arraste.current = { x: e.clientX, largura: ref.current.clientWidth - 58, moveu: false };
    ref.current.setPointerCapture?.(e.pointerId);
  };
  const mover = (e: PE<HTMLButtonElement>) => {
    const a = arraste.current;
    if (!a) return;
    const dx = Math.max(0, Math.min(a.largura, e.clientX - a.x));
    if (dx > 6) a.moveu = true;
    setDesloc(dx);
  };
  const fim = () => {
    const a = arraste.current;
    arraste.current = null;
    if (!a || !a.moveu) return setDesloc(null);
    const passou = (desloc ?? 0) > a.largura * 0.6;
    setDesloc(null);
    if (passou) onMudar(true);
    // marca para o clique que vem logo depois do arraste não desfazer
    if (ref.current) ref.current.dataset.arrastou = "1";
  };
  const clique = () => {
    if (ref.current?.dataset.arrastou) {
      delete ref.current.dataset.arrastou;
      return;
    }
    onMudar(!feito);
  };

  const puxadorLeft = feito ? "calc(100% - 51px)" : desloc != null ? `${5 + desloc}px` : "5px";
  const trilho = feito ? "100%" : desloc != null ? `${58 + desloc}px` : "58px";
  return (
    <button ref={ref} type="button" className={`deslizar${desloc != null ? " arrastando" : ""}`} aria-pressed={feito} disabled={desabilitado}
      onPointerDown={inicio} onPointerMove={mover} onPointerUp={fim} onPointerCancel={fim} onClick={clique}>
      <span className="trilho" aria-hidden="true" style={{ width: trilho }} />
      <span className="puxador" aria-hidden="true" style={{ left: puxadorLeft }}>
        {feito ? <IconCheck size={20} stroke={2.4} /> : <IconArrowRight size={20} stroke={2.2} />}
      </span>
      <span className="texto">{feito ? textoFeito : texto}</span>
    </button>
  );
}

/** Anel de projeto: 44 px, traço 5. */
export function Anel({ valor, total }: { valor: number; total: number }) {
  const c = 2 * Math.PI * 18;
  const alvo = total > 0 ? (valor / total) * c : 0;
  const [p, setP] = useState(() => (reduzir() ? alvo : 0));
  useEffect(() => {
    const t = requestAnimationFrame(() => setP(alvo));
    return () => cancelAnimationFrame(t);
  }, [alvo]);
  return (
    <svg className="anel" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx="22" cy="22" r="18" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="5" />
      {p > 0 && <circle className="prog" cx="22" cy="22" r="18" fill="none" strokeWidth="5" strokeLinecap="round"
        strokeDasharray={`${p.toFixed(1)} ${c.toFixed(1)}`} transform="rotate(-90 22 22)" />}
    </svg>
  );
}

export const Check = ({ tamanho = 15 }: { tamanho?: number }) => (
  <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

// ---------- Explicação de termos (primeira vez) ----------
export const TERMOS = {
  top3: ["Top 3", "as 3 missões do dia. A 1 é a missão principal."],
  diaVencido: ["Dia vencido", "3 itens da sua lista feitos: a missão principal e as rotinas que você marcou."],
  rodada: ["Rodada", "a semana. Você vence com 5 dias vencidos."],
  passe: ["Passe", "as rodadas da temporada, com 3 marcos: a um terço, a dois terços e no fim (em 12 rodadas, semanas 4, 8 e 12)."],
  coringa: ["Coringa", "cobre um dia não vencido. São 2 por mês."],
  combo: ["Combo", "rotinas que andam juntas. Todas feitas no dia valem 50% a mais de XP."],
  versaoMinima: ["Versão mínima", "o menor passo da rotina. Já conta o dia."],
} as const;
export type Termo = keyof typeof TERMOS;

const CHAVE = "cerne.termos";
const lidos = (): string[] => {
  try { return JSON.parse(localStorage.getItem(CHAVE) ?? "[]"); } catch { return []; }
};

/** Termos que só existem no modo jogo. */
const DO_JOGO: ReadonlySet<Termo> = new Set(["diaVencido", "rodada", "passe", "coringa", "combo"]);

export function Explica({ termo }: { termo: Termo }) {
  const [visto, setVisto] = useState(() => lidos().includes(termo));
  const ligado = useModoJogo();
  if (visto || (!ligado && DO_JOGO.has(termo))) return null;
  const [nome, texto] = TERMOS[termo];
  return (
    <div className="explica">
      <span><b>{nome}:</b> {texto}</span>
      <button type="button" className="link" onClick={() => {
        localStorage.setItem(CHAVE, JSON.stringify([...new Set([...lidos(), termo])]));
        setVisto(true);
      }}>Entendi</button>
    </div>
  );
}
