// Casca do Novo Cerne: paisagem do dia, topo com a data e a frase, abas (barra
// flutuante no celular, pílula no computador) e o botão "…". As telas que não mudam
// abrem aqui dentro, sobre a paisagem, com um botão de voltar.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { IconArrowLeft, IconChevronRight, IconX } from "@tabler/icons-react";
import { AnotarRapido, CtxAnotar } from "../app/Casca";
import { useModoJogo } from "../app/modoJogo";
import { useEstadoSync, useSessao } from "../app/sessao";
import { SeletorVersoes } from "../app/SeletorVersoes";
import { SeletorAparencia } from "./SeletorAparencia";
import { IndicadorSync } from "../ui/IndicadorSync";
import { estadoDosAparelhos } from "../telas/Aparelhos";
import { dataLonga } from "../ui/textos";
import type { Jogo } from "../app/dados";
import { Paisagem } from "./Paisagem";
import { InfoDaTela } from "./info/BotaoInfo";
import { abaDe, BotaoMais, CtxMais, NavNova } from "./navegacao";
import "./novo.css";
import "./telas.css";

export default function CascaNova({ jogo, children }: { jogo: Jogo | null; children: ReactNode }) {
  const { pathname } = useLocation();
  const [anotar, setAnotar] = useState(false);
  const [mais, setMais] = useState(false);
  const abrirAnotar = useCallback(() => setAnotar(true), []);
  const abrirMais = useCallback(() => setMais(true), []);
  useEffect(() => setMais(false), [pathname]);

  // ⌘K / Ctrl+K em qualquer lugar; N fora de campos de texto (como no Antigo)
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      const digitando = alvo.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(alvo.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setAnotar(true); }
      else if (!digitando && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === "n" && !mais) { e.preventDefault(); setAnotar(true); }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [mais]);

  return (
    <CtxAnotar.Provider value={abrirAnotar}>
      <div className="novo">
        <CtxMais.Provider value={abrirMais}>
          {jogo ? <CascaComDados jogo={jogo}>{children}</CascaComDados> : <div className="n-ceu" aria-hidden="true" />}
        </CtxMais.Provider>
        {mais && jogo && <FolhaMais jogo={jogo} fechar={() => setMais(false)} />}
        {anotar && <AnotarRapido fechar={() => setAnotar(false)} />}
      </div>
    </CtxAnotar.Provider>
  );
}

/** A tela Escrever do dia monta o próprio topo, sobre a paisagem Mesa (docs/novo-cerne-maquina.md). */
export const ehEscreverDeHoje = (caminho: string) => caminho === "/escrever" || caminho.startsWith("/escrever/");

function CascaComDados({ jogo, children }: { jogo: Jogo; children: ReactNode }) {
  const { pathname } = useLocation();
  const navegar = useNavigate();
  const { key } = useLocation();
  const aba = abaDe(pathname);
  const ano = jogo.hoje.slice(0, 4);

  const nav = <NavNova ano={ano} />;
  const botaoMais = <BotaoMais />;

  if (ehEscreverDeHoje(pathname)) return (
    <>
      <Paisagem estacao={jogo.estacao} fundo="mesa" />
      <div key={pathname} className="n-tela n-tela-escrever">{children}</div>
    </>
  );

  return (
    <>
      <Paisagem estacao={jogo.estacao} />
      <div className={`n-app${aba ? "" : " n-velha"}`}>
        <header className="n-topo">
          {aba ? (
            <div className="n-titulo">
              <p className="n-data"><span>{dataLonga(jogo.hoje)}</span></p>
            </div>
          ) : (
            <button type="button" className="n-b n-voltar" onClick={() => (key === "default" ? navegar("/") : navegar(-1))}>
              <IconArrowLeft size={20} stroke={1.8} aria-hidden="true" /> Voltar
            </button>
          )}
          <div className="n-dir">{nav}<InfoDaTela jogo={jogo} caminho={pathname} />{botaoMais}</div>
        </header>
        <div key={pathname} className="n-tela">{children}</div>
      </div>
    </>
  );
}

/** Folha do "…": versões, as outras telas, Ajustes e a sincronização. */
function FolhaMais({ jogo, fechar }: { jogo: Jogo; fechar: () => void }) {
  const ligado = useModoJogo();
  const { sync } = useSessao();
  const estado = useEstadoSync(sync);
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titulo.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [fechar]);
  const caixa = jogo.missoes.filter((m) => m.status === "entrada").length;
  const links = [
    { para: "/ajustes/aparelhos", nome: "Aparelhos", sub: estado ? `${estadoDosAparelhos(estado).titulo} · conectar outro aparelho` : "conectar outro aparelho" },
    { para: "/missoes", nome: "Missões", sub: caixa ? `${caixa} na Caixa de entrada` : "projetos e fila" },
    { para: "/foco", nome: "Foco", sub: "bloco de 45 ou 90 min" },
    { para: "/diario", nome: "Diário", sub: "o que você anotou em cada dia" },
    { para: "/escrever", nome: "Escrever", sub: "textos e o seu livro" },
    { para: "/biblioteca", nome: "Biblioteca", sub: jogo.livros.find((l) => l.status === "lendo")?.titulo ?? "sua estante" },
    { para: "/agenda/mural", nome: "Mural", sub: "bilhetes" },
    { para: "/dinheiro", nome: "Dinheiro", sub: "guardar no ano e contas do mês" },
    { para: "/revisao", nome: "Revisão do mês", sub: "3 perguntas e a nota" },
    ...(ligado ? [
      { para: "/temporada", nome: "Temporada", sub: "rodadas e floresta" },
      { para: "/loja", nome: "Loja", sub: "recompensas" },
    ] : []),
    { para: "/ajustes", nome: "Ajustes", sub: "tudo chega ao outro aparelho" },
  ];
  return (
    <div className="n-veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <section className="n-folha" role="dialog" aria-modal="true" aria-labelledby="n-t-mais">
        <div className="n-cab">
          <h2 id="n-t-mais" ref={titulo} tabIndex={-1}>Mais</h2>
          <button type="button" className="n-b n-q" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} aria-hidden="true" /></button>
        </div>
        <nav className="n-links" aria-label="Outras telas">
          {links.map((l) => (
            <Link key={l.para} to={l.para} onClick={fechar}>
              <span><b>{l.nome}</b><small>{l.sub}</small></span>
              <IconChevronRight size={18} stroke={1.8} aria-hidden="true" />
            </Link>
          ))}
        </nav>
        <SeletorVersoes estilo="novo" />
        <SeletorAparencia estacao={jogo.estacao} />
        <div className="n-sync"><IndicadorSync estado={estado} /></div>
      </section>
    </div>
  );
}
