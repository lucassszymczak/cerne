// Paisagem do Novo Cerne: duas luzes do mesmo fundo empilhadas. O amanhecer fica embaixo, sempre inteiro;
// o dia aparece por cima conforme a %. Só a opacidade muda.
// Os campos usam a arte da estação (public/floresta); os outros, public/fundos/<slug>.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { luzesDaPaisagem, fundoEmUso, fundoDoTema, ehFundo, type Estacao, type Fundo } from "../jogo";
import { useAparencia } from "../app/tema";
import { useFundoEscolhido } from "../app/fundo";
import { arquivoDoFundo, useArte } from "./fundos";

const base = import.meta.env.BASE_URL;
const LARGA = "(min-width: 900px)";

/** O fundo em uso agora, já com a regra do "sem arte, campos". */
export function useFundoEmUso(): Fundo {
  const { tema } = useAparencia();
  const escolhido = useFundoEscolhido();
  const alvo = ehFundo(escolhido) ? escolhido : fundoDoTema(tema);
  const arte = useArte([alvo]);
  return fundoEmUso(tema, escolhido, arte.temArte);
}

/** O mesmo fundo, mas nulo até saber se a arte existe: evita mostrar os campos por um instante ao abrir. */
function useFundoCerto(): Fundo | null {
  const { tema } = useAparencia();
  const escolhido = useFundoEscolhido();
  const alvo = ehFundo(escolhido) ? escolhido : fundoDoTema(tema);
  const arte = useArte([alvo]);
  return arte.sabido(alvo) ? fundoEmUso(tema, escolhido, arte.temArte) : null;
}

function fontes(f: Fundo, estacao: Estacao, luz: "amanhecer" | "dia", larga: boolean): string[] {
  if (f === "campos") {
    const cena = (e: Estacao, fim = "") => `${base}floresta/${e}/cena-${luz === "dia" ? "por" : luz}${fim}.webp`;
    // sem a larga da estação, a larga do verão ainda é melhor que a vertical ampliada
    return larga ? [...new Set([cena(estacao, "-larga"), cena("verao", "-larga")]), cena(estacao)] : [cena(estacao)];
  }
  const v = arquivoDoFundo(f, `${luz}.webp`);
  return larga ? [arquivoDoFundo(f, `${luz}-larga.webp`), v] : [v];
}

/** Imagem com plano B: sem a versão larga, a vertical ampliada. */
function Img({ srcs, opacity, aoCarregar }: { srcs: string[]; opacity?: number; aoCarregar?: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [srcs.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  return <img src={srcs[Math.min(i, srcs.length - 1)]} alt="" decoding="async" style={opacity == null ? undefined : { opacity }} onLoad={aoCarregar} onError={() => setI((n) => n + 1)} />;
}

function Camadas({ f, estacao, pct, larga, direto, ultima, aoAparecer }: { f: Fundo; estacao: Estacao; pct: number; larga: boolean; direto: boolean; ultima: boolean; aoAparecer: () => void }) {
  // só aparece depois que o amanhecer (a camada de baixo) carregou
  const [pronta, setPronta] = useState(false);
  useEffect(() => { if (pronta && ultima) aoAparecer(); }, [pronta, ultima]); // eslint-disable-line react-hooks/exhaustive-deps
  const { por } = luzesDaPaisagem(pct);
  const alt = useArte([f]).cena(f)?.alturaDoFundo;
  return (
    <div className={`n-luzes${pronta ? " pronta" : ""}${direto ? " direto" : ""}`} data-fundo={f} style={alt == null ? undefined : ({ ["--alt" as string]: `${alt * 100}%` } as CSSProperties)}>
      <Img srcs={fontes(f, estacao, "amanhecer", larga)} aoCarregar={() => setPronta(true)} />
      <Img srcs={fontes(f, estacao, "dia", larga)} opacity={por} />
    </div>
  );
}

export function Paisagem({ estacao, pct }: { estacao: Estacao; pct: number }) {
  const f = useFundoCerto();
  const [larga, setLarga] = useState(() => !!window.matchMedia?.(LARGA).matches);
  useEffect(() => {
    const m = window.matchMedia?.(LARGA);
    if (!m) return;
    const h = () => setLarga(m.matches);
    m.addEventListener?.("change", h);
    return () => m.removeEventListener?.("change", h);
  }, []);
  // troca de fundo: o anterior fica embaixo até o novo carregar e aparecer por cima (0,7 s)
  const [pilha, setPilha] = useState<Fundo[]>(f ? [f] : []);
  useEffect(() => {
    if (f) setPilha((p) => (p[p.length - 1] === f ? p : [...p.filter((x) => x !== f).slice(-1), f]));
  }, [f]);
  // o primeiro fundo entra direto; o efeito é só para a troca
  const primeiro = useRef<Fundo | null>(null);
  if (f && !primeiro.current) primeiro.current = f;
  const [trocou, setTrocou] = useState(false);
  useEffect(() => { if (f && primeiro.current && f !== primeiro.current) setTrocou(true); }, [f]);
  const limpar = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(limpar.current), []);
  const apareceu = (x: Fundo) => {
    clearTimeout(limpar.current);
    limpar.current = setTimeout(() => setPilha((p) => (p[p.length - 1] === x ? [x] : p)), 800);
  };
  return (
    <div className="n-ceu" aria-hidden="true">
      {pilha.map((x, i) => <Camadas key={x} f={x} estacao={estacao} pct={pct} larga={larga} direto={!trocou && x === primeiro.current} ultima={i === pilha.length - 1} aoAparecer={() => apareceu(x)} />)}
    </div>
  );
}
