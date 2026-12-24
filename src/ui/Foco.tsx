// Timer de cozinha (escolha do Lucas em 18/12) e o interruptor.
import { useId, useRef, useState, type PointerEvent as PE } from "react";
import { anguloDoTempo, encaixar, type Duracao } from "../jogo";
import { clique } from "./som";

const CX = 150;
const ponto = (graus: number, r: number) => {
  const a = ((graus - 90) * Math.PI) / 180;
  return [CX + r * Math.cos(a), CX + r * Math.sin(a)] as const;
};

/** Mostrador de 0 a 90; o setor mostra o tempo restante. Parado, girar o botão escolhe 45 ou 90. */
export function TimerCozinha({ minutos, escolher, tamanho = 290, rotulo }: {
  minutos: number; escolher?: (d: Duracao) => void; tamanho?: number; rotulo: string;
}) {
  const id = useId().replace(/:/g, "");
  const svg = useRef<SVGSVGElement>(null);
  const [arraste, setArraste] = useState<number | null>(null);
  const m = arraste ?? minutos;
  const ang = anguloDoTempo(m);
  const [x, y] = ponto(Math.min(ang, 359.9), 105);
  const setor = m <= 0 ? "" : `M150,150 L150,45 A105,105 0 ${ang > 180 ? 1 : 0} 1 ${x.toFixed(1)},${y.toFixed(1)} Z`;

  const minutosDoPonteiro = (e: PE) => {
    const r = svg.current!.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    let g = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (g < 0) g += 360;
    return Math.max(1, Math.min(90, g / 4));
  };
  const soltar = () => {
    if (arraste == null) return;
    const d = encaixar(arraste);
    setArraste(null);
    clique();
    escolher?.(d);
  };

  const marcas = [];
  for (let min = 0; min < 90; min += 5) {
    const g = anguloDoTempo(min);
    const grande = min % 15 === 0;
    const [x1, y1] = ponto(g, 114);
    const [x2, y2] = ponto(g, grande ? 126 : 120);
    marcas.push(<line key={min} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1D1C1A" strokeWidth={grande ? 2.2 : 1.2} strokeLinecap="round" />);
    if (grande) {
      const [tx, ty] = ponto(g, 98);
      marcas.push(<text key={`t${min}`} x={tx} y={ty + 5} textAnchor="middle" fontSize="15" fontWeight="600" fill="#1D1C1A" fontFamily="Outfit, sans-serif">{min}</text>);
    }
  }
  return (
    <svg ref={svg} viewBox="0 0 300 300" width={tamanho} height={tamanho} role="img" aria-label={rotulo} className="timer"
      style={{ touchAction: escolher ? "none" : undefined }}
      onPointerDown={escolher ? (e) => { svg.current?.setPointerCapture(e.pointerId); setArraste(minutosDoPonteiro(e)); } : undefined}
      onPointerMove={escolher ? (e) => arraste != null && setArraste(minutosDoPonteiro(e)) : undefined}
      onPointerUp={escolher ? soltar : undefined} onPointerCancel={escolher ? soltar : undefined}>
      <defs>
        <radialGradient id={`aro${id}`} cx="50%" cy="40%" r="60%"><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.7" stopColor="#E9E3D6" /><stop offset="1" stopColor="#B9B1A0" /></radialGradient>
        <radialGradient id={`bot${id}`} cx="38%" cy="32%" r="70%"><stop offset="0" stopColor="#FFFFFF" stopOpacity="0.65" /><stop offset="0.25" style={{ stopColor: "var(--acc)" }} /><stop offset="1" style={{ stopColor: "var(--acc2)" }} /></radialGradient>
      </defs>
      <circle cx="150" cy="150" r="146" fill={`url(#aro${id})`} />
      <circle cx="150" cy="150" r="130" fill="#F6F1E6" stroke="rgba(0,0,0,0.12)" strokeWidth="2" />
      {setor && <path d={setor} style={{ fill: "var(--acc)" }} opacity="0.35" />}
      {marcas}
      <circle cx="150" cy="150" r="64" fill={`url(#bot${id})`} stroke="rgba(0,0,0,0.18)" strokeWidth="1.5" />
      <g transform={`rotate(${ang.toFixed(1)} 150 150)`} style={{ cursor: escolher ? "grab" : undefined }}>
        <rect x="141" y="92" width="18" height="116" rx="9" fill="#FFFFFF" opacity="0.92" />
        <rect x="146" y="98" width="8" height="26" rx="4" style={{ fill: "var(--acc)" }} />
      </g>
      <polygon points="150,10 143,0 157,0" style={{ fill: "var(--acc)" }} />
    </svg>
  );
}

export function Interruptor({ ligado, mudar, rotulo, descricao, desabilitado }: { ligado: boolean; mudar: (v: boolean) => void; rotulo: string; descricao?: string; desabilitado?: boolean }) {
  return (
    <div className="linha-interruptor">
      <div><span>{rotulo}</span>{descricao && <span className="legenda">{descricao}</span>}</div>
      <button type="button" role="switch" aria-checked={ligado} aria-label={rotulo} className="interruptor" disabled={desabilitado} onClick={() => mudar(!ligado)}><span /></button>
    </div>
  );
}
