// Cartão grande do Novo Cerne: a rodada em passos, com a cena do fundo em uso
// (docs/novo-cerne-fundos.md, seção 3). É só a forma de mostrar: a árvore da rodada
// continua crescendo na Floresta, seja qual for a cena.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { altDaCena, type Fundo, type Estacao, type FaseArvore } from "../jogo";
import { imagensDaArvore, FATOR_FASE } from "../floresta/especies";
import { arquivoDoFundo, type CenaJson } from "./fundos";

const BASE = import.meta.env.BASE_URL;

export interface ArvoresDaCena { atual: { especie: string; fase: FaseArvore }; adultas: { rodada: number; especie: string }[] }

export function CenaDaRodada({ fundo, cena, passo, estacao, arvores }: {
  fundo: Fundo; cena: CenaJson; passo: number; estacao: Estacao; arvores?: ArvoresDaCena;
}) {
  // só o passo que acabou de mudar acende (0,7 s); ao abrir, tudo aparece pronto
  const antes = useRef(passo);
  const [novo, setNovo] = useState<number | null>(null);
  useEffect(() => {
    if (passo > antes.current) setNovo(passo - 1);
    antes.current = passo;
  }, [passo]);
  const alt = altDaCena(fundo, passo);
  return (
    <span className={`n-cena n-cena-${cena.modo} n-cena-f-${fundo}`} role="img" aria-label={alt} data-passo={passo}>
      {cena.modo === "arvore" || fundo === "campos" ? <Arvores estacao={estacao} arvores={arvores} />
        : cena.modo === "passos" ? <Passos fundo={fundo} cena={cena} passo={passo} />
        : cena.modo === "revela" ? <Revela fundo={fundo} cena={cena} passo={passo} novo={novo} />
        : <Trilha fundo={fundo} cena={cena} passo={passo} novo={novo} />}
    </span>
  );
}

function Arvores({ estacao, arvores }: { estacao: Estacao; arvores?: ArvoresDaCena }) {
  return (
    <>
      <img className="n-fundo" src={`${BASE}floresta/${estacao}/cena-por.webp`} alt="" />
      {arvores?.adultas.map((a, i) => (
        <Arvore key={a.rodada} fontes={imagensDaArvore(a.especie, "arvore", estacao)} style={{ left: `${93 - i * 7}%`, height: `${46 - i * 6}%`, bottom: `${22 + i * 2}%`, opacity: .9 - i * .15 }} />
      ))}
      {arvores && <Arvore key={arvores.atual.fase} fontes={imagensDaArvore(arvores.atual.especie, arvores.atual.fase, estacao)} className="n-arv-atual"
        style={{ left: "72%", height: `${Math.max(30, FATOR_FASE[arvores.atual.fase] * 96 + 20)}%` }} />}
    </>
  );
}

function Arvore({ fontes, className = "", style }: { fontes: string[]; className?: string; style: CSSProperties }) {
  const [i, setI] = useState(0);
  if (i >= fontes.length) return null;
  return <img className={`n-arv ${className}`} src={fontes[i]} alt="" style={style} onError={() => setI(i + 1)} />;
}

const quadro = (cena: CenaJson) => ({ ["--prop" as string]: String(cena.proporcao ?? 3.125) }) as CSSProperties;
const pos = ([x, y]: [number, number]): CSSProperties => ({ left: `${x * 100}%`, top: `${y * 100}%` });

/** trilha: a imagem do cartão com luzes, linha, vistos e o veleiro desenhados por cima. */
function Trilha({ fundo, cena, passo, novo }: { fundo: Fundo; cena: CenaJson; passo: number; novo: number | null }) {
  const pts = (cena.pontos ?? []).slice(0, 5);
  const acesos = pts.slice(0, passo);
  const marca = cena.marca ?? "luz";
  const barco = pts[Math.max(0, passo - 1)];
  return (
    <span className="n-quadro" style={quadro(cena)}>
      <img className="n-fundo" src={arquivoDoFundo(fundo, "cartao.webp")} alt="" />
      {marca === "luz" && acesos.length > 1 && (
        <svg className="n-linha" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={acesos.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      {pts.map((p, i) => (
        <i key={i} className={`n-passo n-${marca}${i < passo ? " on" : ""}${i === novo ? " novo" : ""}`} style={pos(p)} />
      ))}
      {passo >= 5 && cena.final?.ponto && <i className="n-final" style={pos(cena.final.ponto)} />}
      {cena.barco && barco && <img className="n-barco" src={arquivoDoFundo(fundo, "barco.webp")} alt="" style={pos(barco)} />}
    </span>
  );
}

/** passos: uma imagem pronta por dia vencido (passo-0 a passo-5); a anterior fica embaixo na troca. */
function Passos({ fundo, cena, passo }: { fundo: Fundo; cena: CenaJson; passo: number }) {
  const [antes, setAntes] = useState<number | null>(null);
  const ultimo = useRef(passo);
  useEffect(() => {
    if (passo === ultimo.current) return;
    setAntes(ultimo.current); ultimo.current = passo;
    const id = setTimeout(() => setAntes(null), 750);
    return () => clearTimeout(id);
  }, [passo]);
  return (
    <span className="n-quadro" style={quadro(cena)}>
      {antes != null && <img className="n-fundo" src={arquivoDoFundo(fundo, `passo-${antes}.webp`)} alt="" />}
      <img key={passo} className={`n-fundo${antes != null ? " n-revela novo" : ""}`} src={arquivoDoFundo(fundo, `passo-${passo}.webp`)} alt="" />
    </span>
  );
}

/** revela: começo e fim com o mesmo enquadramento; cada passo mostra mais uma área do fim. */
function Revela({ fundo, cena, passo, novo }: { fundo: Fundo; cena: CenaJson; passo: number; novo: number | null }) {
  const areas = cena.areas?.length ? cena.areas.slice(0, 5)
    : Array.from({ length: 5 }, (_, i) => [i / 5, 0, 1 / 5, 1] as [number, number, number, number]);
  return (
    <span className="n-quadro" style={quadro(cena)}>
      <img className="n-fundo" src={arquivoDoFundo(fundo, "cartao.webp")} alt="" />
      {areas.slice(0, passo).map(([x, y, w, h], i) => (
        <img key={i} className={`n-fundo n-revela${i === novo ? " novo" : ""}`} src={arquivoDoFundo(fundo, "cartao-fim.webp")} alt=""
          style={{ clipPath: `inset(${y * 100}% ${(1 - x - w) * 100}% ${(1 - y - h) * 100}% ${x * 100}%)` }} />
      ))}
      {cena.gotas && <img className="n-fundo n-gotas" src={`${BASE}floresta/efeitos/gotas-vidro.webp`} alt="" style={{ opacity: .8 * (1 - passo / 5) }} />}
    </span>
  );
}
