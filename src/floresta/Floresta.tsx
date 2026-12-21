// Cena realista da Floresta: cenário da luz em uso, árvores da temporada com
// luz, bruma e sombras, e troca suave de luz (700 ms).
// Etapa 6b (floresta viva): balanço, mudança de fase e de estação, chuva,
// neblina, vaga-lumes e poeira. Pausa fora da tela e com a aba oculta.
import { Fragment, memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Estacao, FaseArvore } from "../jogo";
import { especiePorSlug, imagensDaArvore, NOME_FASE } from "./especies";
import {
  LUZES, cenariosDaEstacao, enquadrar, porNaCena,
  type ArvoreDaCena, type ArvorePosta, type Enquadramento, type Luz,
} from "./cena";
import {
  ESCORRENDO, POEIRA, RESPINGOS, VAGALUMES, balancoDaArvore, lerEstacaoVista, lerFasesVistas,
  mudancasDeFase, registrarEstacao, registrarFases, tamanhoDaFaseAntiga,
} from "./vivo";
import "./floresta.css";

const EFEITOS = `${import.meta.env.BASE_URL}floresta/efeitos/`;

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
const Arvore = memo(function Arvore({ a, luz, estacao, prioridade, antiga }: {
  a: ArvorePosta; luz: Luz; estacao: Estacao; prioridade: boolean;
  /** Fase anterior, quando a árvore acabou de crescer (anima uma vez). */
  antiga?: FaseArvore;
}) {
  const p = LUZES[luz];
  const fontes = imagensDaArvore(a.especie, a.fase, estacao);
  const [src, setSrc] = useState<string | null>(null);
  const mascara: CSSProperties = src ? { WebkitMaskImage: `url("${src}")`, maskImage: `url("${src}")` } : { display: "none" };
  const espelho = a.espelhada ? " espelhada" : "";
  const sombraW = a.largura * 0.79;
  const b = balancoDaArvore(a.fase, a.variacao, luz);
  const ritmo = b ? ({ "--amp": `${b.amp}deg`, "--dur": `${b.dur}s`, "--atraso": `${b.atraso}s` } as CSSProperties) : undefined;
  const velha = antiga ? tamanhoDaFaseAntiga(a.altura, a.fase, antiga) : null;
  return (
    <div className="fl-arvore" style={{ left: a.cx - a.largura / 2, top: a.base - a.altura, width: a.largura, height: a.altura }}>
      {/* sombra de contato, sempre; ela e a sombra comprida não balançam */}
      <span className="fl-contato" style={{ width: sombraW, height: sombraW * 0.2, left: (a.largura - sombraW) / 2, top: a.altura - sombraW * 0.1 }} />
      {p.sombra && a.fase !== "semente" && (
        <span className="fl-sombra" style={{
          width: a.altura * 0.89 * p.sombra.comprimento, height: a.altura * 0.105,
          left: a.largura / 2 - a.altura * 0.47 * p.sombra.comprimento - (a.altura * 0.89 * p.sombra.comprimento) / 2,
          top: a.altura - a.altura * 0.0525, opacity: p.sombra.opacidade, filter: `blur(${Math.max(1, a.altura * 0.02)}px)`,
        }} />
      )}
      <div className={`fl-balanco${b ? " balanca" : ""}`} style={ritmo}>
        <div className={`fl-cresce${antiga ? " anima" : ""}`}>
          <div className={`fl-camadas${espelho}`}>
            <ImagemComReserva fontes={fontes} alt="" style={{ filter: p.filtro }} onCarregar={setSrc}
              loading={prioridade ? "eager" : "lazy"} />
            <span className="fl-luz" style={{ ...mascara, background: p.luz }} />
            {p.brilho && <span className="fl-brilho" style={{ ...mascara, background: p.brilho }} />}
            <span className="fl-bruma" style={{ ...mascara, background: p.bruma, opacity: a.bruma }} />
          </div>
        </div>
        {antiga && velha && (
          <div className="fl-antiga" style={{ left: (a.largura - velha.largura) / 2, top: a.altura - velha.altura, width: velha.largura, height: velha.altura }}>
            <div className={`fl-camadas${espelho}`}>
              <ImagemComReserva fontes={imagensDaArvore(a.especie, antiga, estacao)} alt="" style={{ filter: p.filtro }} />
            </div>
          </div>
        )}
      </div>
      {antiga && (
        <span className="fl-nascer" style={{ left: a.largura / 2, top: a.altura }} aria-hidden="true">
          {[0, 1, 2].map((i) => <span key={`t${i}`} className="fl-terra" style={{ ["--i" as string]: i - 1 } as CSSProperties} />)}
          {Array.from({ length: 10 }, (_, i) => (
            <span key={`f${i}`} className="fl-faisca" style={{
              left: ((i * 37) % 100 - 50) * (a.largura / 160), ["--sobe" as string]: `${-(40 + ((i * 23) % 41))}px`, animationDelay: `${(i % 5) * 60}ms`,
            } as CSSProperties} />
          ))}
        </span>
      )}
      {a.atual && <span className="fl-etiqueta">Esta rodada</span>}
    </div>
  );
});

/**
 * Riscos de chuva: a camada de longe (finos, 0,35, volta em 12 s) e a de perto
 * (mais longos, 0,6, volta em 6 s), na mesma inclinação. A metade de baixo
 * repete a de cima, para a volta não aparecer.
 */
function Chuva({ perto }: { perto: boolean }) {
  const n = perto ? 26 : 44;
  const riscos: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const x = (i * (perto ? 41.3 : 37.3)) % 100;
    const y = (i * 53.7) % 50;
    const c = perto ? 3 + ((i * 7) % 3) : 1 + ((i * 7) % 12) / 10;  // comprimento em % da altura
    const larg = perto ? 1 : 0.7;
    for (const d of [0, 50]) {
      riscos.push(<line key={`${i}-${d}`} x1={`${x}%`} y1={`${y + d}%`} x2={`${x - c * 0.3}%`} y2={`${y + d + c}%`}
        stroke="rgb(225,232,245)" strokeOpacity={perto ? 0.3 + ((i * 13) % 10) / 40 : 0.45 + ((i * 13) % 17) / 40} strokeWidth={larg} />);
    }
  }
  return (
    <div className={`fl-chuva ${perto ? "perto" : "longe"}`} aria-hidden="true">
      <svg width="100%" height="200%" preserveAspectRatio="none">{riscos}</svg>
    </div>
  );
}

/** Respingos no chão, gotas no vidro e as que escorrem (só na luz de chuva). */
function ChuvaNoChaoENoVidro({ en, L, A }: { en: Enquadramento; L: number; A: number }) {
  const [semGotas, setSemGotas] = useState(false);
  const chao = A - en.horizonte;
  return (
    <>
      {RESPINGOS.map((r, i) => (
        <span key={i} className="fl-respingo" style={{ left: r.x * L, top: en.horizonte + r.y * chao, animationDelay: `${r.atraso}s` }} />
      ))}
      {!semGotas && (
        <img className="fl-gotas" src={`${EFEITOS}gotas-vidro.webp`} alt="" decoding="async" draggable={false}
          style={{ width: en.iw, height: en.ih, left: en.esquerda, top: en.topo }} onError={() => setSemGotas(true)} />
      )}
      {ESCORRENDO.map((g, i) => (
        <span key={i} className="fl-escorre" style={{
          left: g.x * L, top: g.y * A, ["--dist" as string]: `${g.dist}px`, animationDuration: `${g.dur}s`, animationDelay: `${g.atraso}s`,
        } as CSSProperties} />
      ))}
    </>
  );
}

/** Uma faixa de neblina: a imagem repetida numa tira que anda sem ida e volta. */
function FaixaDeNeblina({ y, L, opacidade, dur, sentido }: { y: number; L: number; opacidade: number; dur: number; sentido: 1 | -1 }) {
  const [falta, setFalta] = useState(false);
  const W = Math.min(L, 900);
  const H = (W * 576) / 1024;
  if (falta) return null;
  return (
    <div className="fl-neblina" style={{ top: y - H / 2, height: H, opacity: opacidade }} aria-hidden="true">
      <div className={`fl-neblina-tira${sentido < 0 ? " volta" : ""}`} style={{
        width: L + W, backgroundImage: `url("${EFEITOS}neblina.webp")`, backgroundSize: `${W}px ${H}px`,
        ["--passo" as string]: `${-W}px`, animationDuration: `${dur}s`,
      } as CSSProperties} />
      {/* só para saber se o arquivo existe: sem ele, a faixa não aparece */}
      <img src={`${EFEITOS}neblina.webp`} alt="" hidden onError={() => setFalta(true)} />
    </div>
  );
}

/** Vaga-lumes da noite, abaixo do horizonte. */
function Vagalumes({ en, L, A }: { en: Enquadramento; L: number; A: number }) {
  const chao = A - en.horizonte;
  return (
    <>
      {VAGALUMES.map((v, i) => (
        <span key={i} className="fl-vagalume" style={{
          left: v.x * L, top: en.horizonte + v.y * chao, ["--dx" as string]: `${v.dx}px`, ["--dy" as string]: `${v.dy}px`,
          animationDuration: `${v.caminho}s`, animationDelay: `${v.atraso}s`,
        } as CSSProperties}>
          <span style={{ animationDuration: `${v.piscar}s`, animationDelay: `${v.atraso / 3}s` }} />
        </span>
      ))}
    </>
  );
}

/** Poeira de luz no feixe: à direita no pôr do sol, no alto no amanhecer. */
function Poeira({ luz, en, L }: { luz: Luz; en: Enquadramento; L: number }) {
  const direita = luz === "por";
  return (
    <>
      {POEIRA.map((g, i) => (
        <span key={i} className="fl-poeira" style={{
          left: direita ? L * (0.55 + g.x * 0.43) : L * (0.1 + g.x * 0.8),
          top: direita ? en.horizonte * (0.35 + g.y * 0.9) : en.horizonte * (0.1 + g.y * 0.75),
          width: g.tam, height: g.tam, animationDuration: `${g.dur}s`, animationDelay: `${g.atraso}s`,
        }} />
      ))}
    </>
  );
}

/** Uma camada completa (cenário + árvores + clima) de uma luz. */
function Camada({ luz, estacao, en, L, A, postas, visivel, onPronta, mudancas, classe }: {
  luz: Luz; estacao: Estacao; en: Enquadramento; L: number; A: number; postas: ArvorePosta[]; visivel: boolean; onPronta?: () => void;
  mudancas?: Map<string, FaseArvore>; classe?: string;
}) {
  // neblina: duas faixas entre as árvores, cada uma atrás das árvores mais à frente
  const chao = A - en.horizonte;
  const faixas = luz === "neblina"
    ? [{ y: en.horizonte + chao * 0.1, opacidade: 0.3, dur: 60, sentido: 1 as const }, { y: en.horizonte + chao * 0.36, opacidade: 0.45, dur: 90, sentido: -1 as const }]
    : [];
  // árvores e clima só entram depois do cenário; até lá, fica o céu do tema
  const [cenarioOk, setCenarioOk] = useState(false);
  const desenhadas = new Set<number>();
  const faixasAntes = (base: number) => faixas.map((f, i) => {
    if (desenhadas.has(i) || f.y > base - 4) return null;
    desenhadas.add(i);
    return <FaixaDeNeblina key={`n${i}`} y={f.y} L={L} opacidade={f.opacidade} dur={f.dur} sentido={f.sentido} />;
  });
  return (
    <div className={`fl-camada${classe ? ` ${classe}` : ""}`} style={{ opacity: visivel ? 1 : 0 }}>
      <ImagemComReserva className="fl-cenario" fontes={cenariosDaEstacao(estacao, luz)} alt=""
        style={{ width: en.iw, height: en.ih, left: en.esquerda, top: en.topo }}
        onCarregar={() => { setCenarioOk(true); onPronta?.(); }} />
      {cenarioOk && (<>
      {luz === "noite" && <span className="fl-noite" style={{ top: en.horizonte - 20 }} />}
      {(luz === "por" || luz === "amanhecer") && <Poeira luz={luz} en={en} L={L} />}
      {postas.map((a) => (
        <Fragment key={`${a.rodada}-${a.especie}`}>
          {faixasAntes(a.base)}
          <Arvore a={a} luz={luz} estacao={estacao} prioridade antiga={mudancas?.get(a.domingo)} />
        </Fragment>
      ))}
      {faixasAntes(Infinity)}
      {luz === "noite" && <Vagalumes en={en} L={L} A={A} />}
      {luz === "chuva" && (
        <>
          <Chuva perto={false} />
          <ChuvaNoChaoENoVidro en={en} L={L} A={A} />
          <Chuva perto />
        </>
      )}
      </>)}
    </div>
  );
}

/** Folga mínima entre a etiqueta "Esta rodada" e a fileira de luzes. */
export const DISTANCIA_DAS_LUZES = 12;
/** Quanto a cena pode descer para isso (fração da altura). */
const DESCIDA_MAXIMA = 0.2;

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

  // pausa tudo fora da tela e com a aba oculta
  const [pausada, setPausada] = useState(false);
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    let visivel = true;
    const atualizar = () => setPausada(!visivel || document.hidden);
    const io = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([e]) => { visivel = e.isIntersecting; atualizar(); })
      : null;
    io?.observe(el);
    document.addEventListener("visibilitychange", atualizar);
    return () => { io?.disconnect(); document.removeEventListener("visibilitychange", atualizar); };
  }, []);

  // mudança de fase: compara com o que o aparelho já viu, anima uma vez e registra
  const [mudancas, setMudancas] = useState<Map<string, FaseArvore>>(new Map());
  const chaveFases = arvores.map((a) => `${a.domingo}:${a.fase}`).join("|");
  useLayoutEffect(() => {
    const m = mudancasDeFase(arvores, lerFasesVistas());
    registrarFases(arvores);
    if (!m.size || reduzir()) return;
    setMudancas(m);
    const t = setTimeout(() => setMudancas(new Map()), 1300);
    return () => clearTimeout(t);
  }, [chaveFases]);

  // estação nova (domingo das rodadas 4, 7 e 10): a anterior some em 1,2 s, uma vez
  const [estacaoAntiga, setEstacaoAntiga] = useState<Estacao | null>(null);
  useLayoutEffect(() => {
    const vista = lerEstacaoVista();
    registrarEstacao(estacao);
    if (!vista || vista === estacao || reduzir()) return;
    setEstacaoAntiga(vista);
    const t = setTimeout(() => setEstacaoAntiga(null), 1300);
    return () => clearTimeout(t);
  }, [estacao]);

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

  // etiqueta "Esta rodada": logo acima da copa e a 12 px ou mais da fileira de luzes.
  // Se não couber, a cena desce o mínimo; passando do limite, só a etiqueta desce.
  const [desceCena, setDesceCena] = useState(0);
  useLayoutEffect(() => setDesceCena(0), [tam.L, tam.A]);
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const ajustar = () => {
      const luzes = el.parentElement?.querySelector(".luzes");
      const et = el.querySelector<HTMLElement>(".fl-camada:not(.fl-estacao-sai) .fl-etiqueta");
      if (!et) return;
      const atual = parseFloat(et.style.getPropertyValue("--desce")) || 0;
      const falta = luzes ? luzes.getBoundingClientRect().bottom + DISTANCIA_DAS_LUZES - (et.getBoundingClientRect().top - atual) : 0;
      if (falta > 0.5 && desceCena + falta <= tam.A * DESCIDA_MAXIMA) { et.style.setProperty("--desce", "0px"); setDesceCena((d) => d + falta); return; }
      et.style.setProperty("--desce", `${Math.max(0, Math.ceil(falta))}px`);
    };
    ajustar();
    document.fonts?.ready.then(ajustar);
  });

  const { L, A } = tam;
  const en = L && A ? enquadrar(L, A, alvoHorizonte, desceCena) : null;
  return (
    <div ref={caixa} className={`floresta${pausada ? " pausada" : ""} ${className ?? ""}`} role="img" aria-label={descricao}>
      {en && camadas.map((c) => (
        <Camada key={c.luz} luz={c.luz} estacao={estacao} en={en} L={L} A={A}
          postas={porNaCena(arvores, L, en, LUZES[c.luz].brumaForca)} mudancas={mudancas}
          visivel={c.pronta || camadas.length === 1} onPronta={() => pronta(c.luz)} />
      ))}
      {en && estacaoAntiga && (
        <Camada key={`estacao-${estacaoAntiga}`} classe="fl-estacao-sai" luz={luz} estacao={estacaoAntiga} en={en} L={L} A={A}
          postas={porNaCena(arvores, L, en, LUZES[luz].brumaForca)} visivel />
      )}
      <span className="fl-sombra-topo" />
    </div>
  );
}

/**
 * Gotas no vidro sobre o cartão "Esta rodada" (luz de chuva): o mesmo arquivo
 * da cena, recortado pelo cartão, no mesmo lugar em que está na cena.
 */
export function GotasNoCartao() {
  const ref = useRef<HTMLSpanElement>(null);
  const [estilo, setEstilo] = useState<CSSProperties | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let t = 0;
    const medir = () => {
      const gotas = [...document.querySelectorAll<HTMLImageElement>(".floresta img.fl-gotas")].at(-1);
      const cartao = el.parentElement;
      if (!gotas || !cartao || !gotas.complete || !gotas.naturalWidth) { setEstilo(null); return; }
      clearInterval(t);   // achou: daqui em diante só mede de novo se a janela mudar
      const g = gotas.getBoundingClientRect();
      const c = cartao.getBoundingClientRect();
      setEstilo({
        backgroundImage: `url("${gotas.src}")`, backgroundSize: `${g.width}px ${g.height}px`,
        backgroundPosition: `${g.left - c.left}px ${g.top - c.top}px`,
      });
    };
    t = window.setInterval(medir, 500);   // espera a cena carregar
    medir();
    addEventListener("resize", medir);
    return () => { clearInterval(t); removeEventListener("resize", medir); };
  }, []);
  return <span ref={ref} className="fl-gotas-cartao" style={estilo ?? { display: "none" }} aria-hidden="true" />;
}

/** Frase para o leitor de tela. */
export function descreverFloresta(arvores: ArvoreDaCena[], estacao: string, nomeLuz: string) {
  if (!arvores.length) return `Floresta da temporada, ${estacao}, ${nomeLuz}. Ainda sem árvores: a primeira nasce na abertura da temporada.`;
  const adultas = arvores.filter((a) => a.fase === "arvore").length;
  const atual = arvores.find((a) => a.atual);
  return `Floresta da temporada, ${estacao}, ${nomeLuz}. ${adultas} ${adultas === 1 ? "árvore adulta" : "árvores adultas"} e ${arvores.length - adultas} crescendo.` +
    (atual ? ` Esta rodada: ${especiePorSlug(atual.especie).nome}, ${NOME_FASE[atual.fase]}.` : "");
}
