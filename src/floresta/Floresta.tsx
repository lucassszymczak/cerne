// Cena realista da Floresta: cenário da luz em uso, árvores da temporada com
// luz, bruma e sombras, e troca suave de luz (700 ms).
import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Estacao } from "../jogo";
import { especiePorSlug, imagensDaArvore, NOME_FASE } from "./especies";
import {
  LUZES, cenariosDaEstacao, enquadrar, porNaCena,
  type ArvoreDaCena, type ArvorePosta, type Enquadramento, type Luz,
} from "./cena";
import "./floresta.css";

const reduzir = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.reduzir === "sim");

/** Imagem que tenta a próxima da lista se uma faltar; sem nenhuma, não desenha. */
function ImagemComReserva({ fontes, onCarregar, ...resto }: { fontes: string[]; onCarregar?: (src: string) => void } & Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src">) {
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [fontes.join("|")]);
  if (i >= fontes.length) return null;
  return (
    <img {...resto} src={fontes[i]} decoding="async" draggable={false}
      onError={() => setI((n) => n + 1)} onLoad={() => onCarregar?.(fontes[i])} />
  );
}

/** Uma árvore com as quatro camadas de luz, mascaradas pela própria imagem. */
const Arvore = memo(function Arvore({ a, luz, estacao, prioridade }: { a: ArvorePosta; luz: Luz; estacao: Estacao; prioridade: boolean }) {
  const p = LUZES[luz];
  const fontes = imagensDaArvore(a.especie, a.fase, estacao);
  const [src, setSrc] = useState<string | null>(null);
  const mascara: CSSProperties = src ? { WebkitMaskImage: `url("${src}")`, maskImage: `url("${src}")` } : { display: "none" };
  const espelho = a.espelhada ? " espelhada" : "";
  const sombraW = a.largura * 0.79;
  return (
    <div className="fl-arvore" style={{ left: a.cx - a.largura / 2, top: a.base - a.altura, width: a.largura, height: a.altura }}>
      {/* sombra de contato, sempre */}
      <span className="fl-contato" style={{ width: sombraW, height: sombraW * 0.2, left: (a.largura - sombraW) / 2, top: a.altura - sombraW * 0.1 }} />
      {p.sombra && a.fase !== "semente" && (
        <span className="fl-sombra" style={{
          width: a.altura * 0.89 * p.sombra.comprimento, height: a.altura * 0.105,
          left: a.largura / 2 - a.altura * 0.47 * p.sombra.comprimento - (a.altura * 0.89 * p.sombra.comprimento) / 2,
          top: a.altura - a.altura * 0.0525, opacity: p.sombra.opacidade, filter: `blur(${Math.max(1, a.altura * 0.02)}px)`,
        }} />
      )}
      <div className={`fl-camadas${espelho}`}>
        <ImagemComReserva fontes={fontes} alt="" style={{ filter: p.filtro }} onCarregar={setSrc}
          loading={prioridade ? "eager" : "lazy"} />
        <span className="fl-luz" style={{ ...mascara, background: p.luz }} />
        {p.brilho && <span className="fl-brilho" style={{ ...mascara, background: p.brilho }} />}
        <span className="fl-bruma" style={{ ...mascara, background: p.bruma, opacity: a.bruma }} />
      </div>
      {a.atual && <span className="fl-etiqueta">Esta rodada</span>}
    </div>
  );
});

/** Riscos finos de chuva (só na luz de chuva). */
function Chuva() {
  const riscos = Array.from({ length: 70 }, (_, i) => {
    const x = (i * 37.3) % 100;
    const y = (i * 53.7) % 100;
    const c = 10 + ((i * 7) % 12);
    return <line key={i} x1={`${x}%`} y1={`${y}%`} x2={`${x - 0.6}%`} y2={`${y + c / 10}%`} stroke={`rgba(225,232,245,${0.13 + ((i * 13) % 17) / 100})`} strokeWidth="1" />;
  });
  return (
    <div className="fl-chuva" aria-hidden="true">
      <svg width="100%" height="200%" preserveAspectRatio="none">{riscos}</svg>
    </div>
  );
}

/** Uma camada completa (cenário + árvores) de uma luz. */
function Camada({ luz, estacao, en, postas, visivel, onPronta }: {
  luz: Luz; estacao: Estacao; en: Enquadramento; postas: ArvorePosta[]; visivel: boolean; onPronta: () => void;
}) {
  return (
    <div className="fl-camada" style={{ opacity: visivel ? 1 : 0 }}>
      <ImagemComReserva className="fl-cenario" fontes={cenariosDaEstacao(estacao, luz)} alt=""
        style={{ width: en.iw, height: en.ih, left: en.esquerda, top: en.topo }} onCarregar={onPronta} />
      {luz === "noite" && <span className="fl-noite" style={{ top: en.horizonte - 20 }} />}
      {postas.map((a) => <Arvore key={`${a.rodada}-${a.especie}`} a={a} luz={luz} estacao={estacao} prioridade />)}
      {luz === "chuva" && <Chuva />}
    </div>
  );
}

export interface PropsFloresta {
  arvores: ArvoreDaCena[];
  luz: Luz;
  estacao: Estacao;
  /** Onde fica o horizonte na área (fração da altura). */
  alvoHorizonte?: number;
  className?: string;
  descricao: string;
}

export function Floresta({ arvores, luz, estacao, alvoHorizonte, className, descricao }: PropsFloresta) {
  const caixa = useRef<HTMLDivElement>(null);
  const [tam, setTam] = useState({ L: 0, A: 0 });
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const medir = () => setTam({ L: el.clientWidth, A: el.clientHeight });
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // camadas: a luz atual e, durante a troca, a anterior por baixo
  const [camadas, setCamadas] = useState<Array<{ luz: Luz; pronta: boolean }>>([{ luz, pronta: false }]);
  useEffect(() => {
    setCamadas((c) => {
      if (c.at(-1)?.luz === luz) return c;
      if (reduzir()) return [{ luz, pronta: true }];
      return [...c.filter((x) => x.pronta).slice(-1), { luz, pronta: false }];
    });
  }, [luz]);
  const pronta = (l: Luz) => {
    setCamadas((c) => c.map((x) => (x.luz === l ? { ...x, pronta: true } : x)));
    if (!reduzir()) setTimeout(() => setCamadas((c) => (c.at(-1)?.luz === l ? c.filter((x) => x.luz === l) : c)), 760);
  };

  const { L, A } = tam;
  const en = L && A ? enquadrar(L, A, alvoHorizonte) : null;
  return (
    <div ref={caixa} className={`floresta ${className ?? ""}`} role="img" aria-label={descricao}>
      {en && camadas.map((c) => (
        <Camada key={c.luz} luz={c.luz} estacao={estacao} en={en}
          postas={porNaCena(arvores, L, en, LUZES[c.luz].brumaForca)}
          visivel={c.pronta || camadas.length === 1} onPronta={() => pronta(c.luz)} />
      ))}
      <span className="fl-sombra-topo" />
    </div>
  );
}

/** Frase para o leitor de tela. */
export function descreverFloresta(arvores: ArvoreDaCena[], estacao: string, nomeLuz: string) {
  if (!arvores.length) return `Floresta da temporada, ${estacao}, ${nomeLuz}. Ainda sem árvores: a primeira nasce na abertura da temporada.`;
  const adultas = arvores.filter((a) => a.fase === "arvore").length;
  const atual = arvores.find((a) => a.atual);
  return `Floresta da temporada, ${estacao}, ${nomeLuz}. ${adultas} ${adultas === 1 ? "árvore adulta" : "árvores adultas"} e ${arvores.length - adultas} crescendo.` +
    (atual ? ` Esta rodada: ${especiePorSlug(atual.especie).nome}, ${NOME_FASE[atual.fase]}.` : "");
}
