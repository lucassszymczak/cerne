// Confirmação do app (Etapa 7), no lugar do window.confirm: folha em vidro escuro
// que diz em uma linha o que vai acontecer. O foco começa em "Cancelar".
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export interface PedidoConfirmacao {
  /** A pergunta, curta: "Apagar esta missão?" */
  titulo: string;
  /** O que vai acontecer, em uma linha. */
  texto: string;
  /** O verbo do botão: "Apagar", "Arquivar". */
  acao: string;
}

type Confirmar = (p: PedidoConfirmacao) => Promise<boolean>;
const Contexto = createContext<Confirmar>(async () => false);

export const useConfirmar = () => useContext(Contexto);

export function ProvedorConfirmar({ children }: { children: ReactNode }) {
  const [pedido, setPedido] = useState<(PedidoConfirmacao & { responder: (v: boolean) => void }) | null>(null);
  const confirmar = useCallback<Confirmar>((p) => new Promise((responder) => setPedido({ ...p, responder })), []);
  const responder = (v: boolean) => { pedido?.responder(v); setPedido(null); };
  return (
    <Contexto.Provider value={confirmar}>
      {children}
      {pedido && <Folha pedido={pedido} responder={responder} />}
    </Contexto.Provider>
  );
}

function Folha({ pedido, responder }: { pedido: PedidoConfirmacao; responder: (v: boolean) => void }) {
  const cancelar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const voltar = document.activeElement as HTMLElement | null;
    cancelar.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && responder(false);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("keydown", esc); voltar?.focus?.(); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return createPortal(
    <div className="veu" onClick={(e) => e.target === e.currentTarget && responder(false)}>
      <div className="folha confirmar" role="alertdialog" aria-modal="true" aria-labelledby="cf-titulo" aria-describedby="cf-texto">
        <h2 id="cf-titulo">{pedido.titulo}</h2>
        <p id="cf-texto" className="apoio">{pedido.texto}</p>
        <div className="botoes">
          <button type="button" className="botao crescer" onClick={() => responder(true)}>{pedido.acao}</button>
          <button ref={cancelar} type="button" className="botao crescer" onClick={() => responder(false)}>Cancelar</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
