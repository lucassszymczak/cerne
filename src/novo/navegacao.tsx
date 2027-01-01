// Abas e botão "…" do Novo Cerne, também usados pela tela Escrever, que monta o próprio topo.
import { createContext, useContext } from "react";
import { Link, useLocation } from "react-router-dom";
import { IconCalendar, IconChartDonut, IconDots, IconSun, IconTargetArrow } from "@tabler/icons-react";

const ABAS = [
  { para: "/", nome: "Hoje", Icone: IconSun },
  { para: "/agenda", nome: "Agenda", Icone: IconCalendar },
  { para: "/vida", nome: "Vida", Icone: IconChartDonut },
  { para: "/ano", nome: "", Icone: IconTargetArrow }, // o nome é o ano atual
] as const;

// o Mural é uma tela do menu "Mais", com "Voltar", e não uma aba da agenda nova
export const abaDe = (caminho: string) =>
  caminho === "/" ? "/" : caminho.startsWith("/agenda") && !caminho.startsWith("/agenda/mural") ? "/agenda" : caminho === "/vida" ? "/vida" : caminho === "/ano" ? "/ano" : null;

/** Abre a folha do "…" (versões, aparência, outras telas). */
export const CtxMais = createContext<() => void>(() => {});

export function NavNova({ ano }: { ano: string }) {
  const { pathname } = useLocation();
  const aba = abaDe(pathname);
  return (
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
}

export function BotaoMais() {
  const abrir = useContext(CtxMais);
  return (
    <button type="button" className="n-b n-q" aria-label="Versões e mais" aria-haspopup="dialog" onClick={abrir}>
      <IconDots size={20} stroke={1.8} aria-hidden="true" />
    </button>
  );
}
