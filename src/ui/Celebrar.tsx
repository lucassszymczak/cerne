// Aviso de conquista e confete. Só em 3 casos: rodada vencida (com o baú),
// marco do passe liberado e projeto concluído. Sem animação nem confete com
// prefers-reduced-motion ou "Reduzir animações": nada aparece na tela; só o
// leitor de tela anuncia a conquista.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { animacoesLigadas } from "../app/tema";
import { useModoJogo } from "../app/modoJogo";

export interface Aviso { titulo: string; texto?: string }

const Ctx = createContext<(a: Aviso) => void>(() => {});
export const useCelebrar = () => useContext(Ctx);

const CORES = ["var(--acc)", "var(--acc2)", "var(--gold)", "#FFFFFF"];

function Confete() {
  const pecas = useRef(
    Array.from({ length: 42 }, (_, i) => ({
      x: (i * 23.7) % 100,
      atraso: (i % 7) * 40,
      giro: (i * 47) % 360,
      deriva: ((i * 31) % 40) - 20,
      cor: CORES[i % 4],
      w: 6 + (i % 3) * 2,
    })),
  ).current;
  return (
    <div className="confete" aria-hidden="true">
      {pecas.map((p, i) => (
        <span key={i} style={{
          left: `${p.x}%`, width: p.w, height: p.w * 0.45, background: p.cor, animationDelay: `${p.atraso}ms`,
          ["--giro" as string]: `${p.giro}deg`, ["--deriva" as string]: `${p.deriva}px`,
        }} />
      ))}
    </div>
  );
}

export function ProvedorCelebrar({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<(Aviso & { n: number; confete: boolean }) | null>(null);
  const ligado = useModoJogo();
  // com o jogo desligado não há aviso nem confete (a conquista continua sendo registrada)
  const celebrar = useCallback((a: Aviso) => { if (ligado) setAviso((x) => ({ ...a, n: (x?.n ?? 0) + 1, confete: animacoesLigadas() })); }, [ligado]);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3000);
    return () => clearTimeout(t);
  }, [aviso]);
  return (
    <Ctx.Provider value={celebrar}>
      {children}
      {createPortal(
        <div className="aviso-area" role="status" aria-live="polite">
          {aviso && (
            <div key={aviso.n} className={aviso.confete ? "aviso-conquista" : "so-leitor"}>
              <b>{aviso.titulo}</b>
              {aviso.texto && <span className="apoio">{aviso.texto}</span>}
            </div>
          )}
          {aviso?.confete && <Confete key={`c${aviso.n}`} />}
        </div>,
        document.body,
      )}
    </Ctx.Provider>
  );
}
