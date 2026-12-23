// Subtela de Ajustes (Etapa 7b): "Voltar" de verdade no celular, título 32/38 e o
// foco no título ao abrir. No computador, a lista fica ao lado e o título vira h2.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { IconChevronLeft } from "@tabler/icons-react";

const LARGO = "(min-width: 1024px)";

/** Computador (1024 px ou mais): lista e subtela lado a lado. */
export function useLargo() {
  const [largo, setLargo] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.(LARGO).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(LARGO);
    if (!mq) return;
    const mudar = () => setLargo(mq.matches);
    mq.addEventListener?.("change", mudar);
    return () => mq.removeEventListener?.("change", mudar);
  }, []);
  return largo;
}

export const CtxLargo = createContext(false);

export function Subtela({ titulo, apoio, focar = true, children }: { titulo: string; apoio?: string; focar?: boolean; children: ReactNode }) {
  const largo = useContext(CtxLargo);
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focar) ref.current?.focus();
  }, [focar]);
  const Titulo = largo ? "h2" : "h1";
  return (
    <>
      {!largo && (
        <Link to="/ajustes" className="voltar-link"><IconChevronLeft size={20} stroke={1.8} aria-hidden="true" /> Ajustes</Link>
      )}
      <div className="subtela-cab">
        <Titulo ref={ref} tabIndex={-1} className="titulo-subtela" id="t-subtela">{titulo}</Titulo>
        {apoio && <span className="apoio">{apoio}</span>}
      </div>
      {children}
    </>
  );
}
