// Paisagem do Novo Cerne: três luzes do mesmo fundo empilhadas. A noite fica embaixo;
// amanhecer e dia aparecem conforme a % do dia. Só a opacidade muda.
// Os campos usam a arte da estação (public/floresta); os outros, public/fundos/<slug>.
import { useEffect, useState, type CSSProperties } from "react";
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

function fontes(f: Fundo, estacao: Estacao, luz: "noite" | "amanhecer" | "dia", larga: boolean): string[] {
  if (f === "campos") return [`${base}floresta/${estacao}/cena-${luz === "dia" ? "por" : luz}.webp`];
  const v = arquivoDoFundo(f, `${luz}.webp`);
  return larga ? [arquivoDoFundo(f, `${luz}-larga.webp`), v] : [v];
}

/** Imagem com plano B: sem a versão larga, a vertical ampliada. */
function Img({ srcs, opacity }: { srcs: string[]; opacity?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [srcs.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  return <img src={srcs[Math.min(i, srcs.length - 1)]} alt="" decoding="async" style={opacity == null ? undefined : { opacity }} onError={() => setI((n) => n + 1)} />;
}

function Camadas({ f, estacao, pct, larga }: { f: Fundo; estacao: Estacao; pct: number; larga: boolean }) {
  const l = luzesDaPaisagem(pct);
  const cena = useArte([f]).cena(f), alt = cena?.alturaDoFundo;
  return (
    <div className={`n-luzes${f === "campos" ? "" : " n-novo-fundo"}`} data-fundo={f} style={alt == null ? undefined : ({ ["--alt" as string]: `${alt * 100}%` } as CSSProperties)}>
      <Img srcs={fontes(f, estacao, "noite", larga)} />
      <Img srcs={fontes(f, estacao, "amanhecer", larga)} opacity={l.amanhecer} />
      <Img srcs={fontes(f, estacao, "dia", larga)} opacity={l.por} />
      {/* leitura: quanto mais claro o céu, mais escura a parte de cima (4,5:1 em 0, 50 e 100%) */}
      <i className="n-reforco" style={{ opacity: cena?.reforco ?? Math.max(.35, l.por, l.amanhecer * .6) }} />
    </div>
  );
}

export function Paisagem({ estacao, pct }: { estacao: Estacao; pct: number }) {
  const f = useFundoEmUso();
  const [larga, setLarga] = useState(() => !!window.matchMedia?.(LARGA).matches);
  useEffect(() => {
    const m = window.matchMedia?.(LARGA);
    if (!m) return;
    const h = () => setLarga(m.matches);
    m.addEventListener?.("change", h);
    return () => m.removeEventListener?.("change", h);
  }, []);
  // troca de fundo: o anterior fica embaixo enquanto o novo aparece (0,7 s)
  const [anterior, setAnterior] = useState<Fundo | null>(null);
  const [atual, setAtual] = useState(f);
  useEffect(() => {
    if (f === atual) return;
    setAnterior(atual); setAtual(f);
    const id = setTimeout(() => setAnterior(null), 750);
    return () => clearTimeout(id);
  }, [f]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="n-ceu" aria-hidden="true">
      {anterior && <Camadas key={`a-${anterior}`} f={anterior} estacao={estacao} pct={pct} larga={larga} />}
      <Camadas key={atual} f={atual} estacao={estacao} pct={pct} larga={larga} />
    </div>
  );
}
