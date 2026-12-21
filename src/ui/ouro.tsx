// Ouro que entra (Etapa 6): a moeda pequena que voa até o saldo, o número que
// sobe até o novo valor (400 ms) e o gancho que percebe o momento em que algo
// passou a valer (por exemplo, o dia que acabou de ser vencido).
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animacoesLigadas } from "../app/tema";
import { numero } from "./textos";

const MOEDA_PEQUENA = `${import.meta.env.BASE_URL}objetos/moeda-128.webp`;

/** Quando a moeda que voa chega ao saldo; o número espera por ela. */
let chegadaDaMoeda = 0;

/** Elemento do saldo de ouro na tela, se estiver visível. */
function saldoVisivel(): Element | null {
  for (const el of document.querySelectorAll("[data-saldo-ouro]")) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) return el;
  }
  return null;
}

/**
 * Uma moeda pequena sai de `origem` e voa em arco até o saldo (600 ms), depois
 * de `atraso` ms. Só se o saldo estiver visível e as animações ligadas.
 * Devolve true se voou.
 */
export function voarMoeda(origem: Element, atraso = 0): boolean {
  if (!animacoesLigadas()) return false;
  const alvo = saldoVisivel();
  if (!alvo) return false;
  const a = origem.getBoundingClientRect();
  const b = alvo.getBoundingClientRect();
  const lado = 24;
  const x0 = a.left + a.width / 2 - lado / 2, y0 = a.top + a.height / 2 - lado / 2;
  const x1 = b.left + b.width / 2 - lado / 2, y1 = b.top + b.height / 2 - lado / 2;
  // arco: curva com o ponto de controle acima dos dois pontos
  const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - Math.max(60, Math.abs(x1 - x0) * 0.35);
  const quadros: Keyframe[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    quadros.push({ transform: `translate(${x}px, ${y}px) scale(${1 - 0.25 * t})`, opacity: t > 0.9 ? (1 - t) * 10 : 1 });
  }
  const img = document.createElement("img");
  img.src = MOEDA_PEQUENA; img.alt = ""; img.setAttribute("aria-hidden", "true"); img.className = "moeda-voando";
  img.style.width = img.style.height = `${lado}px`;
  img.style.transform = `translate(${x0}px, ${y0}px)`;
  img.style.opacity = "0";
  document.body.appendChild(img);
  chegadaDaMoeda = performance.now() + atraso + 600;
  const anim = img.animate(quadros, { duration: 600, delay: atraso, easing: "cubic-bezier(.45,.05,.55,.95)", fill: "both" });
  anim.onfinish = anim.oncancel = () => img.remove();
  return true;
}

/** Número de ouro ou XP que conta até o novo valor em 400 ms. */
export function NumeroQueSobe({ valor, className, formatar = numero }: { valor: number; className?: string; formatar?: (n: number) => string }) {
  const [mostrado, setMostrado] = useState(valor);
  const anterior = useRef(valor);
  useEffect(() => {
    const de = anterior.current;
    anterior.current = valor;
    if (de === valor) return;
    if (!animacoesLigadas()) { setMostrado(valor); return; }
    let quadro = 0;
    // a espera é lida no primeiro quadro: a moeda que voa é lançada no mesmo
    // ciclo em que o saldo muda, às vezes logo depois deste efeito
    let comeco: number | null = null;
    const passo = (agora: number) => {
      if (comeco === null) comeco = agora + Math.max(0, chegadaDaMoeda - agora);
      const t = Math.min(1, Math.max(0, (agora - comeco) / 400));
      const suave = 1 - (1 - t) * (1 - t);
      setMostrado(Math.round(de + (valor - de) * suave));
      if (t < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => { cancelAnimationFrame(quadro); setMostrado(valor); };
  }, [valor]);
  return <span className={className}>{formatar(mostrado)}</span>;
}

/**
 * Conta as vezes em que `cond` passou de falso a verdadeiro com a tela aberta.
 * Ignora o primeiro segundo, quando os dados ainda estão chegando do aparelho.
 */
export function useEntrou(cond: boolean): number {
  const antes = useRef(cond);
  const montado = useRef(performance.now());
  const [vezes, setVezes] = useState(0);
  useLayoutEffect(() => {
    if (cond && !antes.current && performance.now() - montado.current > 1000) setVezes((n) => n + 1);
    antes.current = cond;
  }, [cond]);
  return vezes;
}
