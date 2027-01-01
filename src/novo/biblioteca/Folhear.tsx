// O livro aberto de "Escritos por mim" (docs/novo-cerne-biblioteca.md, item 8): a capa fechada gira
// em 1 s e mostra a folha; cada folha vira em 0,62 s. Celular, uma página; computador, duas. Passa por
// botão, toque, arraste e setas; "Fechar" e Esc saem. Com "Reduzir animações", troca direto.
// O texto do diário só é desenhado aqui: nada sai do aparelho nem vai para log.
import "@fontsource/special-elite/latin-400.css";
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as PE } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { IconArrowLeft, IconArrowRight } from "@tabler/icons-react";
import { emFolhas, gravarTitulo, SEM_PAGINA, tituloDoLivro, type Folha, type Numero, type Secao } from "../../jogo/escritos";
import { NomeDoLivro } from "./Escritos";
import { tocarSom } from "./sons";

export interface LivroParaFolhear {
  qual: "meu" | "temporada";
  capa: { titulo: string; sub: string };
  rosto: { titulo: string; sub?: string; nota?: string };
  numeros?: Numero[];
  secoes: Secao[];
  /** Sem página marcada: uma folha com o convite para a tela Escrever. */
  vazio?: boolean;
}

type Pagina =
  | { k: "rosto"; titulo: string; sub?: string; nota?: string }
  | { k: "numeros"; numeros: Numero[] }
  | { k: "folha"; f: Folha }
  | { k: "vazio" }
  | { k: "branca" };

type Anim = { t: "capa" } | { t: "virar"; de: number; pa: number; s: 1 | -1 };

const base = `${import.meta.env.BASE_URL}biblioteca/`;
const calmo = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.reduzir === "sim";

/** Página do diário que está à vista (para "Pôr no livro"). */
export const paginaDaFolha = (p: Pagina | undefined) => (p?.k === "folha" && p.f.tipo === "diario" ? p.f.chave.split(":")[0] : null);

// O mesmo desenho em JSX (para ver) e em DOM (para medir): mudou um, mude o outro.
function Corpo({ f }: { f: Folha }) {
  if (f.tipo === "diario")
    return <div className="bb-corpo">{f.titulo && <p className="bb-dt">{f.titulo}</p>}{f.entradas.map((e, i) => <p key={i} className="bb-txt">{e.texto}</p>)}</div>;
  return (
    <div className="bb-corpo bb-imp">
      {f.titulo && <h3>{f.titulo}</h3>}
      {f.entradas.map((e, i) => (e.nota ? <p key={i} className="bb-nota">{e.texto}</p> : <p key={i}>{e.rotulo && <b>{e.rotulo} </b>}{e.texto}</p>))}
    </div>
  );
}
function corpoDom(f: Folha) {
  const el = (tag: string, cls: string, txt?: string) => { const x = document.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; };
  const c = el("div", f.tipo === "diario" ? "bb-corpo" : "bb-corpo bb-imp");
  if (f.tipo === "diario") {
    if (f.titulo) c.append(el("p", "bb-dt", f.titulo));
    for (const e of f.entradas) c.append(el("p", "bb-txt", e.texto));
  } else {
    if (f.titulo) c.append(el("h3", "", f.titulo));
    for (const e of f.entradas) {
      if (e.nota) { c.append(el("p", "bb-nota", e.texto)); continue; }
      const p = el("p", "");
      if (e.rotulo) p.append(el("b", "", `${e.rotulo} `));
      p.append(e.texto);
      c.append(p);
    }
  }
  return c;
}

/** Páginas que levam número impresso (a folha de rosto, a folha em branco e o convite não contam). */
const numerada = (p: Pagina | undefined) => p?.k === "folha" || p?.k === "numeros";

/** O contador usa o mesmo número impresso na folha: "páginas 2 e 3 de 5". */
export function contador(P: readonly Pagina[], visiveis: number[]) {
  const total = P.filter(numerada).length;
  const ns = visiveis.filter((n) => numerada(P[n]));
  if (!total) return "";
  if (!ns.length) return `${total} ${total === 1 ? "página" : "páginas"}`;
  return ns.length === 1 ? `página ${ns[0]} de ${total}` : `páginas ${ns[0]} e ${ns[1]} de ${total}`;
}

function Conteudo({ p, n, nome }: { p?: Pagina; n: number; nome?: string | null }) {
  if (!p || p.k === "branca") return null;
  if (p.k === "rosto")
    return <div className="bb-rosto"><h3>{nome ?? p.titulo}</h3>{p.sub && <p className="bb-imp">{p.sub}</p>}{p.nota && <p className="bb-selo">{p.nota}</p>}</div>;
  if (p.k === "vazio")
    return <div className="bb-rosto bb-vazio"><p className="bb-imp">{SEM_PAGINA}</p><Link className="bb-ir" to="/escrever">Ir para Escrever</Link></div>;
  return (
    <>
      {p.k === "numeros" ? (
        <div className="bb-corpo bb-imp"><h3>Em números</h3>
          <dl>{p.numeros.map((x) => <Fragment key={x.rotulo}><dt>{x.valor}</dt><dd>{x.rotulo}</dd></Fragment>)}</dl></div>
      ) : <Corpo f={p.f} />}
      <span className="bb-n">{n}</span>
    </>
  );
}

export default function Folhear({ livro, computador, marca, renomear, fechar }: {
  livro: LivroParaFolhear; computador: boolean;
  marca?: { marcada: (paginaId: string) => boolean; trocar: (paginaId: string) => void };
  /** "Mudar o nome", no alto do livro aberto (só no livro dele). */
  renomear?: { atual: string; salvar: (t: string) => void };
  fechar: () => void;
}) {
  const [nomeando, setNomeando] = useState(false);
  const [nome, setNome] = useState<string | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const proxima = useRef<HTMLButtonElement>(null);
  const [P, setP] = useState<Pagina[]>([]);
  const [i, setI] = useState(0);
  const [anim, setAnim] = useState<Anim | null>(null);
  const d = computador;
  const u = d ? 2 : 1;

  // mede a folha de verdade e quebra o texto onde ele não cabe (nunca corta)
  const montar = useCallback(() => {
    const cx = caixa.current;
    if (!cx) return [] as Pagina[];
    const r = cx.getBoundingClientRect();
    const face = document.createElement("div");
    face.className = d ? "bb-face e" : "bb-face";
    face.style.cssText = `position:absolute;left:0;top:0;width:${d ? r.width / 2 : r.width}px;height:${r.height}px;visibility:hidden;pointer-events:none`;
    cx.appendChild(face);
    const cabe = (f: Folha) => {
      face.replaceChildren(corpoDom(f));
      const c = face.firstElementChild as HTMLElement;
      return c.scrollHeight <= c.clientHeight + 1;
    };
    const folhas = emFolhas(livro.secoes, cabe);
    face.remove();
    const lista: Pagina[] = [
      { k: "rosto", ...livro.rosto },
      ...(livro.numeros ? [{ k: "numeros" as const, numeros: livro.numeros }] : []),
      ...folhas.map((f) => ({ k: "folha" as const, f })),
      ...(livro.vazio ? [{ k: "vazio" as const }] : []),
    ];
    if (d && lista.length % 2) lista.push({ k: "branca" });
    return lista;
  }, [livro, d]);

  // mede só com as letras carregadas (Special Elite e EB Garamond): com outra letra, a folha quebraria errado
  useLayoutEffect(() => {
    let vivo = true;
    const fontes = document.fonts;
    const prontas = fontes?.load
      ? Promise.race([
          Promise.all(['400 16px "Special Elite"', '600 28px "EB Garamond"', '400 18px "EB Garamond"'].map((f) => fontes.load(f).catch(() => []))),
          new Promise((r) => setTimeout(r, 1500)),
        ])
      : Promise.resolve();
    void prontas.then(() => {
      if (!vivo) return;
      setP(montar());
      setI(0);
      if (calmo()) setAnim(null);
      else { tocarSom("tirar"); setAnim({ t: "capa" }); }
      proxima.current?.focus();
    });
    return () => { vivo = false; };
  }, [montar]);

  // tamanho novo (girou o celular, mudou a janela): refaz as folhas e volta ao começo
  useEffect(() => {
    let w = window.innerWidth, t = 0;
    const f = () => { if (window.innerWidth === w) return; w = window.innerWidth; clearTimeout(t); t = window.setTimeout(() => { setAnim(null); setI(0); setP(montar()); }, 150); };
    window.addEventListener("resize", f);
    return () => { window.removeEventListener("resize", f); clearTimeout(t); };
  }, [montar]);

  // quem abriu o livro recebe o foco de volta
  useEffect(() => { const antes = document.activeElement as HTMLElement | null; return () => antes?.focus?.(); }, []);

  const passa = useCallback((s: 1 | -1) => {
    if (anim || i + s * u < 0 || i + s * u >= P.length) return;
    tocarSom("virar");
    if (calmo()) { setI(i + s * u); return; }
    setAnim({ t: "virar", de: i, pa: i + s * u, s });
  }, [anim, i, u, P.length]);

  const sair = useCallback(() => { tocarSom("fechar"); fechar(); }, [fechar]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (nomeando) { if (e.key === "Escape") { e.preventDefault(); setNomeando(false); } return; }
      if (e.key === "Escape") { e.preventDefault(); sair(); }
      else if (e.key === "ArrowRight") passa(1);
      else if (e.key === "ArrowLeft") passa(-1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [passa, sair, nomeando]);

  const x0 = useRef<number | null>(null);
  const solta = (e: PE<HTMLDivElement>) => {
    if (x0.current === null || (e.target as HTMLElement).closest("a, button")) { x0.current = null; return; }
    const dx = e.clientX - x0.current;
    x0.current = null;
    const r = e.currentTarget.getBoundingClientRect();
    passa(Math.abs(dx) > 24 ? (dx < 0 ? 1 : -1) : e.clientX > r.left + r.width * 0.35 ? 1 : -1);
  };

  const face = (n: number, cls = "") => <div className={`bb-face${cls ? ` ${cls}` : ""}`}><Conteudo p={P[n]} n={n} nome={nome} /></div>;
  let dentro: React.ReactNode;
  if (anim?.t === "capa")
    dentro = (
      <>
        <div className="bb-fol">{face(d ? 1 : 0)}</div>
        <div className="bb-fol bb-tampa" onAnimationEnd={(e) => e.animationName === "bb-abre" && setAnim(null)}>
          <div className="bb-face"><div className="bb-tit"><b>{livro.capa.titulo}</b><span>{livro.capa.sub}</span></div></div>
          <div className="bb-face tras" />
        </div>
      </>
    );
  else if (anim?.t === "virar") {
    const { de, pa, s } = anim;
    const fim = (e: React.AnimationEvent) => { if (e.animationName === "bb-gira" || e.animationName === "bb-gira-um") { setI(pa); setAnim(null); } };
    dentro = d ? (
      <>
        <div className="bb-fixe">{face(s > 0 ? de : pa, "e")}</div>
        <div className="bb-fol">{face(s > 0 ? pa + 1 : de + 1)}</div>
        <div className={`bb-fol bb-gira ${s > 0 ? "ida" : "volta"}`} onAnimationEnd={fim}>{face(s > 0 ? de + 1 : pa + 1)}{face(s > 0 ? pa : de, "tras")}</div>
      </>
    ) : (
      <>
        <div className="bb-fol">{face(s > 0 ? pa : de)}</div>
        <div className={`bb-fol bb-gira um ${s > 0 ? "ida" : "volta"}`} onAnimationEnd={fim}>{face(s > 0 ? de : pa)}<div className="bb-face tras" /></div>
      </>
    );
  } else dentro = d ? <><div className="bb-fixe">{face(i, "e")}</div><div className="bb-fol">{face(i + 1)}</div></> : <div className="bb-fol">{face(i)}</div>;

  const vista = paginaDaFolha(P[i]) ?? (d ? paginaDaFolha(P[i + 1]) : null);
  const posto = vista && marca ? marca.marcada(vista) : false;
  const pos = !P.length || anim?.t === "capa" ? "" : contador(P, d ? [i, i + 1] : [i]);
  const estilo = {
    "--ab": `url(${base}aberto-${livro.qual}.webp)`, "--k": `url(${base}capa-${livro.qual}.webp)`,
    "--pd": `url(${base}pag-d.webp)`, "--pe": `url(${base}pag-e.webp)`,
  } as CSSProperties;

  // na raiz do app, fora do cartão de vidro (o desfoque dele prenderia o livro dentro do cartão)
  return createPortal(
    <div className={`bb-leitor bb-${livro.qual}`} role="dialog" aria-modal="true" aria-label={nome ?? livro.capa.titulo} style={estilo}>
      <div className="bb-leitor-cab">
        <button type="button" className="n-b" onClick={sair}>Fechar</button>
        {renomear && !nomeando && (d || !vista) && <button type="button" className="n-b" onClick={() => setNomeando(true)}>Mudar o nome</button>}
        {marca && vista && !anim && !nomeando && (
          <button type="button" className="n-b" aria-pressed={posto} onClick={() => marca.trocar(vista)}>{posto ? "Vai para o livro ✓" : "Pôr no livro"}</button>
        )}
      </div>
      {renomear && nomeando && (
        <div className="bb-leitor-nome">
          <NomeDoLivro atual={nome ?? renomear.atual} fechar={() => setNomeando(false)}
            salvar={(t) => { renomear.salvar(t); setNome(tituloDoLivro(gravarTitulo(t))); }} />
        </div>
      )}
      <div ref={caixa} className={`bb-livro${anim?.t === "capa" ? " abrindo" : ""}`} onPointerDown={(e) => { x0.current = e.clientX; }} onPointerUp={solta}>
        {P.length > 0 && dentro}
      </div>
      <div className="bb-leitor-pe">
        <button type="button" className="n-b n-q" aria-label="Página anterior" disabled={i === 0} onClick={() => passa(-1)}><IconArrowLeft size={20} stroke={1.8} aria-hidden="true" /></button>
        <span className="bb-pos" aria-live="polite">{pos}</span>
        <button ref={proxima} type="button" className="n-b n-q" aria-label="Próxima página" disabled={!P.length || i + u >= P.length} onClick={() => passa(1)}><IconArrowRight size={20} stroke={1.8} aria-hidden="true" /></button>
      </div>
    </div>,
    document.querySelector(".novo") ?? document.body,
  );
}
