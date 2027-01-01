// Biblioteca do Novo Cerne, Parte 4a (docs/novo-cerne-biblioteca.md): o livro em leitura, a estante
// de nogueira ("Quero ler" e "Lidos"), as pilhas na mesa e o campo para pôr um livro na estante.
// Mexe só nos livros e na meta de leitura: sem XP e sem ouro.
import "@fontsource/eb-garamond/500.css";
import "@fontsource/eb-garamond/600.css";
import "./biblioteca.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { IconX } from "@tabler/icons-react";
import { useSessao } from "../../app/sessao";
import { useModoJogo } from "../../app/modoJogo";
import type { Jogo } from "../../app/dados";
import type { Sync } from "../../dados/sync";
import type { RegistroRotina, Rotina } from "../../jogo";
import { useConfirmar } from "../../ui/Confirmar";
import { dataCurta } from "../../ui/textos";
import {
  encherPrateleiras, faltam, lerDigitado, lerPaginas, lidosNoAno, mesmoLivro, montarPilhas, ordenarBiblioteca, rotinaDeLeitura, tituloLidos, TITULO_MAX,
  type Livro,
} from "../../jogo/livros";
import { useAvisoNovo } from "../Aviso";
import { Numero } from "../objetos/Objetos";
import { Capa, Lombada, Pilhas } from "./Livros3D";
import { criarBusca, ESPERA_DIGITAR_MS, MIN_LETRAS, type Sugestao } from "./busca";
import { comecar, definirMeta, editar, lerAte, mais, porNaEstante, terminar, tirar } from "./acoes";
import { tocarSom } from "./sons";
import { EscritosPorMim } from "./Escritos";

const buscarLivros = criarBusca();
const fmt = (n: number) => n.toLocaleString("pt-BR");

function useComputador() {
  const q = "(min-width: 1024px)";
  const [sim, setSim] = useState(() => !!window.matchMedia?.(q).matches);
  useEffect(() => {
    const m = window.matchMedia?.(q);
    if (!m) return;
    const f = () => setSim(m.matches);
    m.addEventListener?.("change", f);
    return () => m.removeEventListener?.("change", f);
  }, []);
  return sim;
}

export default function Biblioteca({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const ligado = useModoJogo();
  const { avisar, el: aviso } = useAvisoNovo();
  const computador = useComputador();
  const livros = jogo.livros;
  const { quero, lidos, lendo } = useMemo(() => ordenarBiblioteca(livros), [livros]);
  const ano = Number(jogo.hoje.slice(0, 4));
  const total = lidosNoAno(livros, ano);
  const meta = jogo.metasLeitura.find((m) => Number(m.ano) === ano)?.livros ?? null;
  const [aberto, setAberto] = useState<{ id: string; editar?: boolean } | null>(null);
  const [entrou, setEntrou] = useState<string | null>(null);
  const estante = useRef<HTMLElement>(null);
  const livroAberto = aberto ? livros.find((l) => l.id === aberto.id) ?? null : null;
  // o hábito Leitura (unidade "paginas") anda junto com o livro em leitura
  const rotina = rotinaDeLeitura(jogo.rotinas);
  const registro = rotina ? jogo.registros.registros.find((r) => r.rotina_id === rotina.id && r.data === jogo.hoje) : undefined;

  const pos = async (id: string, titulo: string) => {
    setEntrou(id);
    setTimeout(() => setEntrou(null), 900);
    requestAnimationFrame(() => estante.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
    setTimeout(() => tocarSom("por"), 520);
    avisar(`${titulo} entrou em "Quero ler".`);
  };

  return (
    <main className="n-clara n-bib" aria-label="Biblioteca">
      <section className="n-solto n-bib-topo">
        <b className="n-bib-g">{total}</b>
        <h1>{tituloLidos(total, ano)}</h1>
        <MetaDoAno sync={sync} ano={ano} meta={meta} total={total} />
        {computador && <EscritosPorMim jogo={jogo} sync={sync} ligado={ligado} computador={computador} lugar="topo" />}
      </section>
      <div className="n-bib-esq">
        <LendoAgora livro={lendo} sync={sync} hoje={jogo.hoje} ligado={ligado} avisar={avisar} editar={(l) => setAberto({ id: l.id, editar: true })}
          rotina={rotina} registro={registro} />
        <PorNaEstante sync={sync} livros={livros} avisar={avisar} posto={pos} />
      </div>
      <div className="n-bib-dir">
        <Estante alvo={estante} quero={quero} lidos={lidos} entrou={entrou} computador={computador} abrir={(l) => { tocarSom("tirar"); setAberto({ id: l.id }); }} />
        {!computador && <EscritosPorMim jogo={jogo} sync={sync} ligado={ligado} computador={computador} lugar="cartao" />}
      </div>
      {livroAberto && sync && (
        <Ficha key={livroAberto.id} livro={livroAberto} livros={livros} sync={sync} hoje={jogo.hoje} editando={!!aberto?.editar} avisar={avisar}
          fechar={() => { tocarSom("fechar"); setAberto(null); }} />
      )}
      {aviso}
    </main>
  );
}

// ---------- alto da tela ----------

function MetaDoAno({ sync, ano, meta, total }: { sync: Sync | null; ano: number; meta: number | null; total: number }) {
  const [mudando, setMudando] = useState(false);
  const [txt, setTxt] = useState(meta ? String(meta) : "");
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => { if (mudando) campo.current?.focus(); }, [mudando]);
  const salvar = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(txt.replace(/\D/g, ""));
    if (sync && n >= 1 && n <= 365) void definirMeta(sync, ano, n);
    setMudando(false);
  };
  if (mudando)
    return (
      <form className="n-bib-meta-f" onSubmit={salvar}>
        <label htmlFor="n-bib-meta">Meta de livros em {ano}</label>
        <input id="n-bib-meta" ref={campo} inputMode="numeric" maxLength={3} value={txt} onChange={(e) => setTxt(e.target.value.replace(/\D/g, ""))} />
        <button type="submit" className="n-b">Salvar</button>
      </form>
    );
  const texto = meta == null ? "Definir uma meta" : total >= meta ? `Meta do ano: ${meta}. Meta batida` : `Meta do ano: ${meta}. Faltam ${meta - total}`;
  return <button type="button" className="n-bib-meta" onClick={() => setMudando(true)}>{texto}</button>;
}

// ---------- Lendo agora ----------

function LendoAgora({ livro, sync, hoje, ligado, avisar, editar: abrirEditar, rotina, registro }: {
  livro: Livro | null; sync: Sync | null; hoje: string; ligado: boolean; avisar: (t: string, acao?: { nome: string; fazer: () => void }) => void; editar: (l: Livro) => void;
  rotina: (Rotina & { nome?: string }) | null; registro: RegistroRotina | undefined;
}) {
  const [naPagina, setNaPagina] = useState(false);
  const [txt, setTxt] = useState("");
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => { if (naPagina) campo.current?.focus(); }, [naPagina]);
  if (!livro)
    return (
      <section className="n-v n-bib-lendo vazio" aria-labelledby="n-bib-t-lendo">
        <h2 id="n-bib-t-lendo">Lendo agora</h2>
        <p className="n-apoio">Escolha um livro da prateleira "Quero ler" e toque em "Começar a ler".</p>
      </section>
    );
  const falta = faltam(livro);
  const depois = (r: { noHabito: number; chegouAoFim: boolean }, aviso: boolean) => {
    if (r.chegouAoFim) avisar("Última página. Terminou?", { nome: "Terminei", fazer: () => void fim() });
    else if (aviso && r.noHabito) avisar(`+${fmt(r.noHabito)} páginas em ${rotina?.nome ?? "Leitura"}`);
  };
  const ir = async (e: FormEvent) => {
    e.preventDefault();
    const n = lerPaginas(txt);
    setNaPagina(false);
    if (sync && n != null) depois(await lerAte(sync, livro, n, hoje, rotina, registro), true);
  };
  const fim = async () => {
    if (!sync) return;
    await terminar(sync, livro, hoje, ligado);
    tocarSom("por");
    avisar(ligado ? `Conquista: Terminou ${livro.titulo}.` : `${livro.titulo} foi para "Lidos".`);
  };
  return (
    <section className="n-v n-bib-lendo" aria-labelledby="n-bib-t-lendo">
      <Capa livro={livro} />
      <div className="n-bib-lendo-d">
        <h2 id="n-bib-t-lendo">Lendo agora</h2>
        <p className="n-bib-lendo-tit">{livro.titulo}</p>
        {livro.paginas ? <Numero valor={fmt(livro.pagina_atual)} comp={`de ${fmt(livro.paginas)} páginas`} /> : <Numero valor={fmt(livro.pagina_atual)} comp="páginas lidas" />}
        {livro.paginas ? (
          <>
            <div className="n-bib-barra" aria-hidden="true"><i style={{ width: `${Math.min(100, (livro.pagina_atual / livro.paginas) * 100)}%` }} /></div>
            <p className="n-apoio">{falta ? `Faltam ${fmt(falta)}.` : "Última página."}</p>
          </>
        ) : (
          <button type="button" className="n-bib-link" onClick={() => abrirEditar(livro)}>Ponha o número de páginas para ver quanto falta.</button>
        )}
      </div>
      {naPagina ? (
        <form className="n-bib-pag" onSubmit={ir}>
          <label htmlFor="n-bib-pag">Estou na página</label>
          <input id="n-bib-pag" ref={campo} inputMode="numeric" maxLength={5} value={txt} onChange={(e) => setTxt(e.target.value.replace(/\D/g, ""))} />
          <button type="submit" className="n-b">Salvar</button>
          <button type="button" className="n-b" onClick={() => setNaPagina(false)}>Voltar</button>
        </form>
      ) : (
        <div className="n-bib-acoes">
          <button type="button" className="n-b" disabled={falta === 0} onClick={async () => { if (sync) depois(await mais(sync, livro, 5, hoje, rotina, registro), false); }}>+5 páginas</button>
          <button type="button" className="n-b" onClick={() => { setTxt(String(livro.pagina_atual || "")); setNaPagina(true); }}>Estou na página…</button>
          <button type="button" className="n-b n-principal" onClick={() => void fim()}>Terminei</button>
        </div>
      )}
    </section>
  );
}

// ---------- Pôr um livro na estante ----------

type Rascunho = { titulo: string; autor: string; paginas: string; doCatalogo: boolean };

function PorNaEstante({ sync, livros, avisar, posto }: {
  sync: Sync | null; livros: readonly Livro[]; avisar: (t: string) => void; posto: (id: string, titulo: string) => void;
}) {
  const [q, setQ] = useState("");
  const [sugestoes, setSugestoes] = useState<Sugestao[]>([]);
  const [form, setForm] = useState<Rascunho | null>(null);
  const busca = useRef<HTMLInputElement>(null);
  const paginas = useRef<HTMLInputElement>(null);

  // a partir de 3 letras, 600 ms depois de parar de digitar; a consulta anterior é cancelada
  useEffect(() => {
    const t = q.trim();
    if (t.length < MIN_LETRAS) { setSugestoes([]); return; }
    const c = new AbortController();
    const id = setTimeout(() => { void buscarLivros(t, c.signal).then((s) => { if (!c.signal.aborted) setSugestoes(s); }); }, ESPERA_DIGITAR_MS);
    return () => { clearTimeout(id); c.abort(); };
  }, [q]);
  useLayoutEffect(() => { if (form) paginas.current?.focus(); }, [form?.doCatalogo, !!form]); // eslint-disable-line react-hooks/exhaustive-deps

  const abrir = (s: Sugestao | null) => {
    const d = s ?? { ...lerDigitado(q), paginas: null };
    setForm({ titulo: d.titulo, autor: d.autor, paginas: d.paginas ? String(d.paginas) : "", doCatalogo: !!s });
  };
  const voltar = () => { setForm(null); requestAnimationFrame(() => busca.current?.focus()); };
  const por = async (e: FormEvent) => {
    e.preventDefault();
    if (!form || !sync) return;
    const novo = { titulo: form.titulo.trim().slice(0, TITULO_MAX), autor: form.autor.trim().slice(0, TITULO_MAX), paginas: lerPaginas(form.paginas) };
    if (!novo.titulo) return;
    if (livros.some((l) => mesmoLivro(l, novo))) { avisar("Esse já está na sua biblioteca."); return; }
    const id = await porNaEstante(sync, livros, novo);
    setForm(null);
    setQ("");
    setSugestoes([]);
    posto(id, novo.titulo);
  };
  const digitado = lerDigitado(q);

  return (
    <section className="n-v n-bib-por" aria-labelledby="n-bib-t-por">
      <h2 id="n-bib-t-por">Pôr um livro na estante</h2>
      {!form ? (
        <>
          <label className="n-apoio" htmlFor="n-bib-q">Digite o título, o autor ou os dois</label>
          <input id="n-bib-q" ref={busca} className="n-bib-campo" autoComplete="off" enterKeyHint="search" placeholder="Dom Casmurro, Machado" value={q} onChange={(e) => setQ(e.target.value)} />
          {digitado.titulo && (
            <ul className="n-bib-sug" aria-label="Opções">
              {sugestoes.map((s, i) => (
                <li key={`${s.titulo}|${s.autor}|${i}`}>
                  <button type="button" onClick={() => abrir(s)}>
                    <span><b>{s.titulo}</b><small>{s.autor || "autor não informado"}</small></span>
                    {s.paginas && <small>{fmt(s.paginas)} páginas</small>}
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => abrir(null)}>
                  <span><b>Pôr "{digitado.titulo}"</b><small>{digitado.autor || "com os seus dados"}</small></span>
                </button>
              </li>
            </ul>
          )}
        </>
      ) : (
        <form className="n-bib-form" onSubmit={por}>
          <label><span className="n-apoio">Título</span>
            <input className="n-bib-campo" required maxLength={TITULO_MAX} autoComplete="off" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} /></label>
          <label><span className="n-apoio">Autor</span>
            <input className="n-bib-campo" maxLength={TITULO_MAX} autoComplete="off" value={form.autor} onChange={(e) => setForm({ ...form, autor: e.target.value })} /></label>
          <label><span className="n-apoio">Número de páginas</span>
            <input ref={paginas} className="n-bib-campo n-bib-num" inputMode="numeric" pattern="[0-9]*" maxLength={5} autoComplete="off" aria-describedby="n-bib-pag-d"
              value={form.paginas} onChange={(e) => setForm({ ...form, paginas: e.target.value.replace(/\D/g, "") })} /></label>
          <p className="n-apoio" id="n-bib-pag-d">{form.doCatalogo && form.paginas ? "Confira no seu exemplar: muda de uma edição para outra." : "Está no fim do livro. Pode deixar em branco e pôr depois."}</p>
          <div className="n-bib-dois">
            <button type="button" className="n-b" onClick={voltar}>Voltar</button>
            <button type="submit" className="n-b n-principal">Pôr na estante</button>
          </div>
        </form>
      )}
    </section>
  );
}

// ---------- estante e mesa ----------

const PADDING_NICHO = 76;

function Estante({ alvo, quero, lidos, entrou, computador, abrir }: {
  alvo: React.Ref<HTMLElement>; quero: Livro[]; lidos: Livro[]; entrou: string | null; computador: boolean; abrir: (l: Livro) => void;
}) {
  const movel = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(0);
  useLayoutEffect(() => {
    const el = movel.current;
    if (!el) return;
    const medir = () => setLargura(el.clientWidth);
    medir();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(medir) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  const util = Math.max(120, (largura || 358) - PADDING_NICHO);
  const q = encherPrateleiras(quero, util, 1);
  const l = encherPrateleiras(lidos, util, 2);
  const sobra = [...l.sobra, ...q.sobra];
  const { pilhas, guardados } = montarPilhas(sobra, computador);
  const vazia = !quero.length && !lidos.length;
  const fileira = (livros: Livro[], nome: string, n: number | null, k: string) => (
    <div className="bb-nicho" key={k}>
      {livros.map((x) => <Lombada key={x.id} livro={x} entrou={entrou === x.id} abrir={abrir} />)}
      {vazia && k === "q" && <p className="bb-vazia">Sua estante está esperando o primeiro livro.</p>}
      <div className="bb-plaq"><span>{nome}</span>{n != null && <span>{n}</span>}</div>
    </div>
  );
  const lidas = l.fileiras.length ? l.fileiras : [[]];
  return (
    <>
      <section ref={alvo} className="n-bib-estante" aria-label="Estante">
        <div className="bb-movel" ref={movel}>
          <div className="bb-tampo" aria-hidden="true" />
          {fileira(q.fileiras[0] ?? [], "Quero ler", quero.length, "q")}
          {lidas.map((f, i) => fileira(f, i ? "" : "Lidos", i ? null : lidos.length, `l${i}`))}
        </div>
      </section>
      {pilhas.length > 0 && (
        <section className="n-bib-mesa" aria-labelledby="n-bib-t-mesa">
          <div className="n-bib-rot"><h2 id="n-bib-t-mesa">Na mesa</h2><span className="n-apoio">{guardados ? `e mais ${guardados} guardados` : "os que não cabem na estante"}</span></div>
          <div className="bb-mesa"><Pilhas pilhas={pilhas} computador={computador} abrir={abrir} /></div>
        </section>
      )}
    </>
  );
}

// ---------- ficha do livro ----------

function Ficha({ livro, livros, sync, hoje, editando, avisar, fechar }: {
  livro: Livro; livros: readonly Livro[]; sync: Sync; hoje: string; editando: boolean; avisar: (t: string) => void; fechar: () => void;
}) {
  const confirmar = useConfirmar();
  const [ed, setEd] = useState(editando);
  const [d, setD] = useState({ titulo: livro.titulo, autor: livro.autor, paginas: livro.paginas ? String(livro.paginas) : "", pagina: String(livro.pagina_atual || "") });
  const primeiro = useRef<HTMLButtonElement>(null);
  const campoPaginas = useRef<HTMLInputElement>(null);
  useEffect(() => {
    (ed ? campoPaginas.current : primeiro.current)?.focus();
  }, [ed]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [fechar]);
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const titulo = d.titulo.trim();
    if (!titulo) return;
    const outro = livros.find((l) => l.id !== livro.id && mesmoLivro(l, { titulo, autor: d.autor.trim() }));
    if (outro) { avisar("Esse já está na sua biblioteca."); return; }
    const paginas = lerPaginas(d.paginas);
    await editar(sync, livro, { titulo, autor: d.autor.trim(), paginas, pagina_atual: Number(d.pagina.replace(/\D/g, "")) || 0 });
    avisar(paginas ? `${titulo}: ${fmt(paginas)} páginas.` : `${titulo}: sem número de páginas.`);
    fechar();
  };
  const tirarDaqui = async () => {
    const ok = await confirmar({ titulo: "Tirar da biblioteca?", texto: `${livro.titulo} sai da estante e do outro aparelho.`, acao: "Tirar" });
    if (!ok) return;
    await tirar(sync, livro);
    avisar(`${livro.titulo} saiu da biblioteca.`);
    fechar();
  };
  return (
    <div className="n-veu bb-veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <section className="n-folha bb-ficha" role="dialog" aria-modal="true" aria-labelledby="bb-t-ficha">
        <div className="n-cab"><span />
          <button type="button" className="n-b n-q" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} aria-hidden="true" /></button></div>
        <Capa livro={livro} grande />
        <div className="bb-ficha-t">
          <h2 id="bb-t-ficha">{livro.titulo}</h2>
          <p className="n-apoio">{[livro.autor.trim() || null, livro.paginas ? `${fmt(livro.paginas)} páginas` : "sem número de páginas"].filter(Boolean).join(" · ")}</p>
          {livro.status === "lido" && livro.terminado_em && <p className="n-apoio">Terminou em {dataCurta(livro.terminado_em)} de {livro.terminado_em.slice(0, 4)}.</p>}
        </div>
        {!ed ? (
          <div className="bb-ficha-acoes">
            {livro.status === "quero" && (
              <button ref={primeiro} type="button" className="n-b n-principal" onClick={async () => { await comecar(sync, livros, livro.id, hoje); fechar(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Começar a ler</button>
            )}
            <button ref={livro.status === "quero" ? undefined : primeiro} type="button" className="n-b" onClick={() => setEd(true)}>Editar</button>
            <button type="button" className="n-b" onClick={fechar}>Guardar</button>
          </div>
        ) : (
          <form className="n-bib-form" onSubmit={salvar}>
            <label><span className="n-apoio">Título</span>
              <input className="n-bib-campo" required maxLength={TITULO_MAX} value={d.titulo} onChange={(e) => setD({ ...d, titulo: e.target.value })} /></label>
            <label><span className="n-apoio">Autor</span>
              <input className="n-bib-campo" maxLength={TITULO_MAX} value={d.autor} onChange={(e) => setD({ ...d, autor: e.target.value })} /></label>
            <div className="n-bib-dois">
              <label><span className="n-apoio">Número de páginas</span>
                <input ref={campoPaginas} className="n-bib-campo" inputMode="numeric" pattern="[0-9]*" maxLength={5} value={d.paginas} onChange={(e) => setD({ ...d, paginas: e.target.value.replace(/\D/g, "") })} /></label>
              <label><span className="n-apoio">Página atual</span>
                <input className="n-bib-campo" inputMode="numeric" pattern="[0-9]*" maxLength={5} value={d.pagina} onChange={(e) => setD({ ...d, pagina: e.target.value.replace(/\D/g, "") })} /></label>
            </div>
            <div className="n-bib-dois">
              <button type="button" className="n-b" onClick={() => (editando ? fechar() : setEd(false))}>Voltar</button>
              <button type="submit" className="n-b n-principal">Salvar</button>
            </div>
            <button type="button" className="n-b bb-tirar" onClick={() => void tirarDaqui()}>Tirar da biblioteca</button>
          </form>
        )}
      </section>
    </div>
  );
}
