// Casca do app: fundo, menu lateral (computador), barra flutuante (celular) e Anotar rápido.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { IconBuildingStore, IconPalette, IconPlus, IconSettings, IconX } from "@tabler/icons-react";
import { IconeNav, type NomeNav } from "../ui/Icones";
import { Marca } from "../ui/Marca";
import { IndicadorSync } from "../ui/IndicadorSync";
import { useEstadoSync, useSessao } from "./sessao";
import { anotar } from "./acoes";
import { AREAS, nivel } from "../jogo";
import { NOME_AREA } from "../ui/textos";
import type { Jogo } from "./dados";

const DESTINOS: Array<{ para: string; nome: string; icone: NomeNav }> = [
  { para: "/", nome: "Hoje", icone: "hoje" },
  { para: "/missoes", nome: "Missões", icone: "missoes" },
  { para: "/foco", nome: "Foco", icone: "foco" },
  { para: "/escrever", nome: "Escrever", icone: "escrever" },
  { para: "/temporada", nome: "Temporada", icone: "temporada" },
];

const CtxAnotar = createContext<() => void>(() => {});
export const useAnotar = () => useContext(CtxAnotar);

const ativo = (para: string, caminho: string) =>
  para === "/" ? caminho === "/" : caminho === para || caminho.startsWith(para + "/") ||
    (para === "/missoes" && (caminho.startsWith("/projetos") || caminho.startsWith("/largada")));

export function Casca({ jogo, children }: { jogo: Jogo | null; children: ReactNode }) {
  const { sync } = useSessao();
  const estado = useEstadoSync(sync);
  const { pathname } = useLocation();
  const [aberto, setAberto] = useState(false);
  const abrir = useCallback(() => setAberto(true), []);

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
            <div><b>Cerne</b><span className="legenda">Temporada {jogo?.temporada.numero ?? 1}</span></div>
          </div>
          <button type="button" className="botao" onClick={abrir}>
            <IconPlus size={20} stroke={2} aria-hidden="true" /> Anotar rápido <span className="atalho-tecla">⌘K</span>
          </button>
          <nav aria-label="Navegação principal">
            {DESTINOS.map((d) => (
              <NavLink key={d.para} to={d.para} aria-current={ativo(d.para, pathname) ? "page" : undefined}>
                <IconeNav nome={d.icone} /> {d.nome}
              </NavLink>
            ))}
            <NavLink to="/loja" aria-current={pathname === "/loja" ? "page" : undefined}>
              <IconBuildingStore size={21} stroke={1.8} aria-hidden="true" /> Loja
            </NavLink>
          </nav>
          <div>
            <span className="legenda" style={{ padding: "0 14px" }}>Áreas da vida</span>
            <div className="areas">
              {AREAS.map((a) => (
                <div key={a}><span>{NOME_AREA[a]}</span><span>nv {nivel(porArea?.[a] ?? 0).nivel}</span></div>
              ))}
            </div>
          </div>
          <div className="rodape">
            <nav aria-label="Configurações">
              <NavLink to="/aparencia" aria-current={pathname === "/aparencia" ? "page" : undefined}><IconPalette size={21} stroke={1.8} aria-hidden="true" /> Aparência</NavLink>
              <NavLink to="/ajustes" aria-current={pathname === "/ajustes" || pathname.startsWith("/ajustes/") ? "page" : undefined}><IconSettings size={21} stroke={1.8} aria-hidden="true" /> Ajustes</NavLink>
            </nav>
            <span className="sync"><IndicadorSync estado={estado} /></span>
          </div>
        </aside>

        <div key={pathname} className="tela-entra">{children}</div>

        <nav className="barra" aria-label="Navegação principal">
          {DESTINOS.map((d) => (
            <NavLink key={d.para} to={d.para} aria-current={ativo(d.para, pathname) ? "page" : undefined}>
              <IconeNav nome={d.icone} /> {d.nome}
            </NavLink>
          ))}
        </nav>
      </div>
      {aberto && <AnotarRapido fechar={() => setAberto(false)} />}
    </CtxAnotar.Provider>
  );
}

/** Folha do Anotar rápido: Enter envia para a Caixa de entrada e a folha continua aberta para a próxima. */
function AnotarRapido({ fechar }: { fechar: () => void }) {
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

/** Topo das telas no celular: marca, + (Anotar rápido), engrenagem (Ajustes) e paleta (Aparência). */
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
        <NavLink to="/ajustes" className="redondo so-celular" aria-label="Ajustes"><IconSettings size={20} stroke={1.8} /></NavLink>
        <NavLink to="/aparencia" className="redondo so-celular" aria-label="Aparência"><IconPalette size={20} stroke={1.8} /></NavLink>
      </div>
    </div>
  );
}
