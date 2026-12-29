// Casca do Novo Cerne: paisagem do dia, topo com a data e a frase, abas (barra
// flutuante no celular, pílula no computador) e o botão "…". As telas que não mudam
// abrem aqui dentro, sobre a paisagem, com um botão de voltar.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { IconArrowLeft, IconCalendar, IconChartDonut, IconChevronRight, IconDots, IconSun, IconTargetArrow, IconX } from "@tabler/icons-react";
import { AnotarRapido, CtxAnotar } from "../app/Casca";
import { useModoJogo } from "../app/modoJogo";
import { useEstadoSync, useSessao } from "../app/sessao";
import { SeletorVersoes } from "../app/SeletorVersoes";
import { SeletorAparencia } from "./SeletorAparencia";
import { IndicadorSync } from "../ui/IndicadorSync";
import { dataLonga } from "../ui/textos";
import { janelaDaRevisao, fraseDoAnel } from "../jogo";
import { rituaisDaVez } from "../telas/Rituais";
import type { Jogo } from "../app/dados";
import { Paisagem } from "./Paisagem";
import { useAnel } from "./useAnel";
import { useMetasDoAno } from "./ano/Ano";
import "./novo.css";

const ABAS = [
  { para: "/", nome: "Hoje", Icone: IconSun },
  { para: "/agenda", nome: "Agenda", Icone: IconCalendar },
  { para: "/vida", nome: "Vida", Icone: IconChartDonut },
  { para: "/ano", nome: "", Icone: IconTargetArrow }, // o nome é o ano atual
] as const;

const abaDe = (caminho: string) =>
  caminho === "/" ? "/" : caminho.startsWith("/agenda") ? "/agenda" : caminho === "/vida" ? "/vida" : caminho === "/ano" ? "/ano" : null;

/** As pílulas ao lado da data: Caixa de entrada e o ritual da vez. */
function pilulasDoTopo(jogo: Jogo, ligado: boolean) {
  const lista: Array<{ para: string; nome: string }> = [];
  const entrada = jogo.missoes.filter((m) => m.status === "entrada").length;
  if (entrada > 0) lista.push({ para: "/missoes?ver=entrada", nome: `${entrada} para triar` });
  for (const { tipo, feito } of rituaisDaVez(jogo)) {
    if (feito) continue;
    const nome = tipo === "abertura" ? "Abrir o dia" : tipo === "fechamento" ? "Fechar o dia" : ligado ? "Fim de rodada" : "Revisão da semana";
    lista.push({ para: `/ritual/${tipo}`, nome });
  }
  const rev = janelaDaRevisao(jogo.hoje);
  if (rev.aberta && !jogo.rituais.some((x) => x.tipo === "mes" && x.chave === rev.mes && (x.notas as { nota?: number } | null)?.nota))
    lista.push({ para: "/revisao", nome: "Revisão do mês" });
  return lista;
}

export default function CascaNova({ jogo, children }: { jogo: Jogo | null; children: ReactNode }) {
  const { pathname } = useLocation();
  const [anotar, setAnotar] = useState(false);
  const [mais, setMais] = useState(false);
  const abrirAnotar = useCallback(() => setAnotar(true), []);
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
        {jogo ? <CascaComDados jogo={jogo} abrirMais={() => setMais(true)}>{children}</CascaComDados> : <div className="n-ceu" aria-hidden="true" />}
        {mais && jogo && <FolhaMais jogo={jogo} fechar={() => setMais(false)} />}
        {anotar && <AnotarRapido fechar={() => setAnotar(false)} />}
      </div>
    </CtxAnotar.Provider>
  );
}

function CascaComDados({ jogo, abrirMais, children }: { jogo: Jogo; abrirMais: () => void; children: ReactNode }) {
  const { pathname } = useLocation();
  const navegar = useNavigate();
  const { key } = useLocation();
  const ligado = useModoJogo();
  const anel = useAnel(jogo);
  const aba = abaDe(pathname);
  const ano = jogo.hoje.slice(0, 4);
  const pilulas = aba === "/" ? pilulasDoTopo(jogo, ligado) : [];

  const nav = (
    <nav className="n-nav" aria-label="Telas">
      <div className="n-seg">
        {ABAS.map(({ para, nome, Icone }) => (
          <Link key={para} to={para} aria-current={aba === para ? "page" : undefined}>
            <Icone size={20} stroke={1.8} aria-hidden="true" />{nome || ano}
          </Link>
        ))}
      </div>
    </nav>
  );
  const botaoMais = (
    <button type="button" className="n-b n-q" aria-label="Versões e mais" aria-haspopup="dialog" onClick={abrirMais}>
      <IconDots size={20} stroke={1.8} aria-hidden="true" />
    </button>
  );

  return (
    <>
      <Paisagem estacao={jogo.estacao} pct={anel.pct} />
      <div className={`n-app${aba ? "" : " n-velha"}`}>
        <header className="n-topo">
          {aba ? (
            <div className="n-titulo">
              <p className="n-data">
                <span>{dataLonga(jogo.hoje)}</span>
                {pilulas.map((p) => <Link key={p.para} to={p.para} className="n-pilula">{p.nome}</Link>)}
              </p>
              {aba === "/" && <h1 aria-live="polite">{fraseDoAnel(anel)}</h1>}
              {aba === "/vida" && <h1>Como está cada área?</h1>}
              {aba === "/ano" && <TituloDoAno jogo={jogo} />}
            </div>
          ) : (
            <button type="button" className="n-b n-voltar" onClick={() => (key === "default" ? navegar("/") : navegar(-1))}>
              <IconArrowLeft size={20} stroke={1.8} aria-hidden="true" /> Voltar
            </button>
          )}
          <div className="n-dir">{nav}{botaoMais}</div>
        </header>
        <div key={pathname} className="n-tela">{children}</div>
      </div>
    </>
  );
}

function TituloDoAno({ jogo }: { jogo: Jogo }) {
  return <h1>{useMetasDoAno(jogo).titulo}</h1>;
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
    { para: "/missoes", nome: "Missões", sub: caixa ? `${caixa} na Caixa de entrada` : "projetos e fila" },
    { para: "/foco", nome: "Foco", sub: "bloco de 45 ou 90 min" },
    { para: "/escrever", nome: "Escrever", sub: "a página do dia" },
    { para: "/agenda/mural", nome: "Mural", sub: "bilhetes" },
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
          <h2 id="n-t-mais" ref={titulo} tabIndex={-1}>Versão e aparência</h2>
          <button type="button" className="n-b n-q" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} aria-hidden="true" /></button>
        </div>
        <SeletorVersoes estilo="novo" />
        <SeletorAparencia estacao={jogo.estacao} />
        <nav className="n-links" aria-label="Outras telas">
          {links.map((l) => (
            <Link key={l.para} to={l.para} onClick={fechar}>
              <span><b>{l.nome}</b><small>{l.sub}</small></span>
              <IconChevronRight size={18} stroke={1.8} aria-hidden="true" />
            </Link>
          ))}
        </nav>
        <div className="n-sync"><IndicadorSync estado={estado} /></div>
      </section>
    </div>
  );
}
