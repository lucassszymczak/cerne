// Paisagem do Novo Cerne: duas luzes do mesmo fundo empilhadas, pela hora do relógio (30/12).
// O amanhecer fica embaixo, sempre inteiro; o dia aparece por cima; por cima de tudo, o tom quente
// do nascer e do pôr do sol (soft-light) e o azul da noite (multiply). Só a opacidade e a cor mudam.
// Os campos usam a arte da estação (public/floresta), com a foto do pôr do sol sobre a do dia no fim
// da tarde; os outros, public/fundos/<slug>.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { horaEmSaoPaulo, luzDoRelogio, porDoSolDosCampos, fundoEmUso, fundoDoTema, ehFundo, type Estacao, type Fundo } from "../jogo";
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

function fontes(f: Fundo, estacao: Estacao, luz: "amanhecer" | "dia" | "por", larga: boolean): string[] {
  if (f === "campos") {
    // o dia usa cena-dia; enquanto a arte não chega, a cena-por é o plano B
    const nomes = luz === "dia" ? ["dia", "por"] : [luz];
    const cena = (e: Estacao, n: string, fim = "") => `${base}floresta/${e}/cena-${n}${fim}.webp`;
    // sem a larga da estação, a larga do verão ainda é melhor que a vertical ampliada
    return [...new Set(nomes.flatMap((n) => (larga ? [cena(estacao, n, "-larga"), cena("verao", n, "-larga"), cena(estacao, n)] : [cena(estacao, n)])))];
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

function Camadas({ f, estacao, dia, por, larga, direto, ultima, aoAparecer }: { f: Fundo; estacao: Estacao; dia: number; por: number; larga: boolean; direto: boolean; ultima: boolean; aoAparecer: () => void }) {
  // só aparece depois que o amanhecer (a camada de baixo) carregou
  const [pronta, setPronta] = useState(false);
  useEffect(() => { if (pronta && ultima) aoAparecer(); }, [pronta, ultima]); // eslint-disable-line react-hooks/exhaustive-deps
  const alt = useArte([f]).cena(f)?.alturaDoFundo;
  return (
    <div className={`n-luzes${pronta ? " pronta" : ""}${direto ? " direto" : ""}`} data-fundo={f} style={alt == null ? undefined : ({ ["--alt" as string]: `${alt * 100}%` } as CSSProperties)}>
      <Img srcs={fontes(f, estacao, "amanhecer", larga)} aoCarregar={() => setPronta(true)} />
      {f === "campos" ? (
        // nos Campos, a foto do pôr do sol fica por cima da do dia; a opacidade "dia" vale para as duas
        <div className="n-grupo-dia" style={{ opacity: dia }}>
          <Img srcs={fontes(f, estacao, "dia", larga)} />
          <Img srcs={fontes(f, estacao, "por", larga)} opacity={por} />
        </div>
      ) : <Img srcs={fontes(f, estacao, "dia", larga)} opacity={dia} />}
    </div>
  );
}

/** A hora de São Paulo, atualizada a cada minuto e quando o app volta para a frente. */
export function useHoraDoRelogio(): number {
  const [hora, setHora] = useState(() => horaEmSaoPaulo(new Date()));
  useEffect(() => {
    const agora = () => setHora(horaEmSaoPaulo(new Date()));
    const id = setInterval(agora, 60_000);
    const vis = () => { if (document.visibilityState === "visible") agora(); };
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("focus", agora);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", vis); window.removeEventListener("focus", agora); };
  }, []);
  return hora;
}

/** Branco até rgb(44,54,104), na proporção da noite: no multiply, branco não muda nada. */
const corDaNoite = (n: number) => `rgb(${Math.round(255 - 211 * n)},${Math.round(255 - 201 * n)},${Math.round(255 - 151 * n)})`;

/** fundo: força uma paisagem (a tela Escrever usa sempre a Mesa), seja qual for a escolhida em Aparência. */
export function Paisagem({ estacao, fundo }: { estacao: Estacao; fundo?: Fundo }) {
  const escolhido = useFundoCerto();
  const f = fundo ?? escolhido;
  const hora = useHoraDoRelogio();
  const luz = luzDoRelogio(hora);
  const por = porDoSolDosCampos(hora);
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
      {pilha.map((x, i) => <Camadas key={x} f={x} estacao={estacao} dia={luz.dia} por={por} larga={larga} direto={!trocou && x === primeiro.current} ultima={i === pilha.length - 1} aoAparecer={() => apareceu(x)} />)}
      <div className="n-quente" style={{ backgroundColor: `rgba(255,140,50,${Math.round(luz.quente * .7 * 1000) / 1000})` }} />
      <div className="n-noite" style={{ backgroundColor: corDaNoite(luz.noite) }} />
    </div>
  );
}
