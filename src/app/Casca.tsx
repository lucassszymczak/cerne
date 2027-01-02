// Casca do app: fundo, menu lateral (computador), barra flutuante (celular) e Anotar rápido.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { IconChevronRight, IconPlus, IconSettings, IconX } from "@tabler/icons-react";
import { IconeBrilho, IconeNav, MoedaSvg, type NomeNav } from "../ui/Icones";
import { useModoJogo } from "./modoJogo";
import { Marca } from "../ui/Marca";
import { IndicadorSync } from "../ui/IndicadorSync";
import { useEstadoSync, useSessao } from "./sessao";
import { anotar } from "./acoes";
import { AREAS, janelaDaRevisao, nivelDaArea } from "../jogo";
import { NOME_AREA, nomeDoMes, numero } from "../ui/textos";
import type { Jogo } from "./dados";

type Destino = { para: string; nome: string; icone: NomeNav; jogo?: boolean };

/** Celular: barra com 4 destinos e o "Mais". */
const BARRA: Destino[] = [
  { para: "/", nome: "Hoje", icone: "hoje" },
  { para: "/agenda", nome: "Agenda", icone: "agenda" },
  { para: "/metas", nome: "Metas", icone: "metas" },
  { para: "/escrever", nome: "Escrever", icone: "escrever" },
];

/** Computador: menu lateral (Temporada e Loja só com o jogo ligado). */
const MENU: Destino[] = [
  { para: "/", nome: "Hoje", icone: "hoje" },
  { para: "/agenda", nome: "Agenda", icone: "agenda" },
  { para: "/metas", nome: "Metas do ano", icone: "metas" },
  { para: "/dinheiro", nome: "Dinheiro", icone: "dinheiro" },
  { para: "/revisao", nome: "Revisão do mês", icone: "revisao" },
  { para: "/missoes", nome: "Missões", icone: "missoes" },
  { para: "/foco", nome: "Foco", icone: "foco" },
  { para: "/escrever", nome: "Escrever", icone: "escrever" },
  { para: "/temporada", nome: "Temporada", icone: "temporada", jogo: true },
  { para: "/loja", nome: "Loja", icone: "loja", jogo: true },
];

/** Destinos que moram na folha "Mais" do celular. */
const NO_MAIS = ["/missoes", "/projetos", "/largada", "/foco", "/dinheiro", "/revisao", "/temporada", "/loja", "/floresta", "/bau"];

export const CtxAnotar = createContext<() => void>(() => {});
export const useAnotar = () => useContext(CtxAnotar);

const ativo = (para: string, caminho: string) =>
  para === "/" ? caminho === "/" : caminho === para || caminho.startsWith(para + "/") ||
    (para === "/missoes" && (caminho.startsWith("/projetos") || caminho.startsWith("/largada"))) ||
    (para === "/temporada" && (caminho.startsWith("/floresta") || caminho.startsWith("/bau")));
const naFolhaMais = (caminho: string) => NO_MAIS.some((p) => caminho === p || caminho.startsWith(p + "/"));

export function Casca({ jogo, children }: { jogo: Jogo | null; children: ReactNode }) {
  const { sync } = useSessao();
  const estado = useEstadoSync(sync);
  const { pathname } = useLocation();
  const [aberto, setAberto] = useState(false);
  const [mais, setMais] = useState(false);
  const ligado = useModoJogo();
  const abrir = useCallback(() => setAberto(true), []);
  useEffect(() => setMais(false), [pathname]);

  // ⌘K / Ctrl+K em qualquer lugar; N fora de campos de texto
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      const digitando = alvo.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(alvo.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAberto(true);
      } else if (!digitando && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        setAberto(true);
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  const porArea = jogo?.xpTemporada.porArea;
  return (
    <CtxAnotar.Provider value={abrir}>
      <div className="app">
        <aside className="menu cartao" aria-label="Menu">
          <div className="topo-marca">
            <span className="selo"><Marca tamanho={26} /></span>
            <div><b>Cerne</b><span className="legenda">{ligado ? `Temporada ${jogo?.temporada.numero ?? 1}` : (jogo?.hoje ?? "").slice(0, 4)}</span></div>
          </div>
          <button type="button" className="botao" onClick={abrir}>
            <IconPlus size={20} stroke={2} aria-hidden="true" /> Anotar rápido <span className="atalho-tecla">⌘K</span>
          </button>
          <nav aria-label="Navegação principal">
            {MENU.filter((d) => ligado || !d.jogo).map((d) => (
              <NavLink key={d.para} to={d.para} aria-current={ativo(d.para, pathname) ? "page" : undefined}>
                <IconeNav nome={d.icone} /> {d.nome}
              </NavLink>
            ))}
          </nav>
          {ligado && (
            <div>
              <span className="legenda" style={{ padding: "0 14px" }}>Áreas da vida</span>
              <div className="areas">
                {AREAS.map((a) => (
                  <div key={a}><span>{NOME_AREA[a]}</span><span>nv {nivelDaArea(porArea?.[a] ?? 0).nivel}</span></div>
                ))}
              </div>
            </div>
          )}
          <div className="rodape">
            <nav aria-label="Configurações">
              <NavLink to="/ajustes" aria-current={pathname === "/ajustes" || pathname.startsWith("/ajustes/") ? "page" : undefined}><IconSettings size={21} stroke={1.8} aria-hidden="true" /> Ajustes</NavLink>
            </nav>
            <span className="sync"><IndicadorSync estado={estado} /></span>
          </div>
        </aside>

        <div key={pathname} className="tela-entra">{children}</div>

        <nav className="barra" aria-label="Navegação principal">
          {BARRA.map((d) => (
            <NavLink key={d.para} to={d.para} aria-current={!mais && ativo(d.para, pathname) ? "page" : undefined}>
              <IconeNav nome={d.icone} /> {d.nome}
            </NavLink>
          ))}
          <button type="button" aria-haspopup="dialog" aria-expanded={mais} aria-current={mais || naFolhaMais(pathname) ? "page" : undefined}
            onClick={() => setMais(!mais)}>
            <IconeNav nome="mais" /> Mais
          </button>
        </nav>
      </div>
      {mais && jogo && <FolhaMais jogo={jogo} ligado={ligado} fechar={() => setMais(false)} />}
      {aberto && <AnotarRapido fechar={() => setAberto(false)} />}
    </CtxAnotar.Provider>
  );
}

/** Folha do Anotar rápido: Enter envia para a Caixa de entrada e a folha continua aberta para a próxima. */
export function AnotarRapido({ fechar }: { fechar: () => void }) {
  const { sync } = useSessao();
  const [texto, setTexto] = useState("");
  const [enviados, setEnviados] = useState(0);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    campo.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [fechar]);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!sync || !texto.trim()) return;
    await anotar(sync, texto);
    setTexto("");
    setEnviados((n) => n + 1);
  };
  return (
    <div className="veu" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <form className="folha" role="dialog" aria-modal="true" aria-labelledby="anotar-titulo" onSubmit={enviar}>
        <div className="folha-cab">
          <h2 id="anotar-titulo">Anotar rápido</h2>
          <button type="button" className="redondo" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} /></button>
        </div>
        <label className="so-leitor" htmlFor="anotar-campo">O que você quer anotar</label>
        <input id="anotar-campo" ref={campo} className="campo" value={texto} onChange={(e) => setTexto(e.target.value)}
          placeholder="Uma ideia, uma tarefa, um lembrete" autoComplete="off" enterKeyHint="send" maxLength={300} />
        <span className="legenda" role="status" aria-live="polite">
          {enviados > 0 ? `${enviados === 1 ? "Anotado" : `${enviados} anotados`} na Caixa de entrada.` : "Enter envia para a Caixa de entrada."}
        </span>
        <button type="submit" className="botao botao-principal" disabled={!texto.trim()}>Anotar</button>
      </form>
    </div>
  );
}

/** Folha "Mais" do celular (tela 09): Missões, Foco, Dinheiro, Revisão do mês e, com o jogo, Temporada e Loja. */
function FolhaMais({ jogo, ligado, fechar }: { jogo: Jogo; ligado: boolean; fechar: () => void }) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titulo.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [fechar]);
  const caixa = jogo.missoes.filter((m) => m.status === "entrada").length;
  const abertas = jogo.missoes.filter((m) => m.status === "aberta").length;
  const rev = janelaDaRevisao(jogo.hoje);
  const itens: Array<{ para: string; nome: string; sub: string; icone: ReactNode; fim?: ReactNode }> = [
    { para: "/missoes", nome: "Missões", sub: `${caixa} na Caixa de entrada · ${abertas} ${abertas === 1 ? "aberta" : "abertas"}`, icone: <IconeBrilho nome="alvo" /> },
    { para: "/foco", nome: "Foco", sub: "bloco de 45 ou 90 min", icone: <IconeBrilho nome="cronometro" /> },
    { para: "/dinheiro", nome: "Dinheiro", sub: "quanto você guardou no ano", icone: <IconeBrilho nome="carteira" /> },
    { para: "/revisao", nome: "Revisão do mês", sub: rev.aberta ? `aberta · ${nomeDoMes(rev.mes)}` : `abre em ${rev.abreEm.slice(8, 10)}/${rev.abreEm.slice(5, 7)}`, icone: <IconeBrilho nome="folha" /> },
  ];
  const doJogo = ligado ? [
    { para: "/temporada", nome: "Temporada", sub: `rodada ${Math.max(1, jogo.rodada ?? 1)} de ${jogo.rodadasTotal} · floresta`, icone: <IconeBrilho nome="bandeira" /> },
    { para: "/loja", nome: "Loja", sub: `${jogo.lojaItens.filter((i) => i.ativo).length} recompensas`, icone: <MoedaSvg tamanho={30} />,
      fim: <span className="ouro-txt">{numero(jogo.ouro.saldo)} ouro</span> },
  ] : [];
  const linha = (i: (typeof itens)[number], ultima: boolean) => (
    <Link key={i.para} to={i.para} className={`mais-linha${ultima ? " ultima" : ""}`} onClick={fechar}>
      <span className="mais-esq">{i.icone}<span className="mais-txt"><span className="t">{i.nome}</span><span className="r">{i.sub}</span></span></span>
      {i.fim ?? <IconChevronRight size={18} stroke={2} aria-hidden="true" className="mais-seta" />}
    </Link>
  );
  return (
    <div className="veu veu-mais" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <section className="folha-mais" role="dialog" aria-modal="true" aria-labelledby="t-mais">
        <span className="puxador" aria-hidden="true" />
        <div className="folha-cab">
          <h2 id="t-mais" ref={titulo} tabIndex={-1}>Mais</h2>
          <button type="button" className="redondo" aria-label="Fechar" onClick={fechar}><IconX size={20} stroke={1.8} /></button>
        </div>
        <nav aria-labelledby="t-mais">
          {itens.map((i, n) => linha(i, n === itens.length - 1 && !doJogo.length))}
          {doJogo.length > 0 && <span className="legenda mais-grupo">Modo jogo</span>}
          {doJogo.map((i, n) => linha(i, n === doJogo.length - 1))}
        </nav>
      </section>
    </div>
  );
}

/** Topo das telas no celular: marca, + (Anotar rápido), calendário (Agenda) e engrenagem (Ajustes). */
export function Topo({ titulo, sub }: { titulo?: string; sub?: string }) {
  const abrir = useAnotar();
  return (
    <div className="topo">
      <div className="topo-marca">
        <span className="selo"><Marca tamanho={26} /></span>
        <div><b>{titulo ?? "Cerne"}</b>{sub && <span className="legenda">{sub}</span>}</div>
      </div>
      <div className="topo-acoes">
        <button type="button" className="redondo" aria-label="Anotar rápido" onClick={abrir}><IconPlus size={20} stroke={2} /></button>
        <NavLink to="/agenda" className="redondo so-celular" aria-label="Agenda"><IconeNav nome="agenda" tamanho={20} /></NavLink>
        <NavLink to="/ajustes" className="redondo so-celular" aria-label="Ajustes"><IconSettings size={20} stroke={1.8} /></NavLink>
      </div>
    </div>
  );
}
