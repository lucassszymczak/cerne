// Aviso curto do Novo Cerne, com uma ação opcional ("Desfazer"). Some sozinho.
import { useCallback, useEffect, useState } from "react";

type Aviso = { t: string; n: number; acao?: { nome: string; fazer: () => void } };

export function useAvisoNovo(ms = 5000) {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  useEffect(() => { if (!aviso) return; const id = setTimeout(() => setAviso(null), aviso.acao ? ms : 3200); return () => clearTimeout(id); }, [aviso, ms]);
  const avisar = useCallback((t: string, acao?: Aviso["acao"]) => setAviso((x) => ({ t, acao, n: (x?.n ?? 0) + 1 })), []);
  const el = (
    <div className="n-aviso" role="status" aria-live="polite">
      {aviso && (
        <span key={aviso.n} className={aviso.acao ? "com-acao" : undefined}>
          {aviso.t}
          {aviso.acao && <button type="button" className="n-b" onClick={() => { aviso.acao!.fazer(); setAviso(null); }}>{aviso.acao.nome}</button>}
        </span>
      )}
    </div>
  );
  return { avisar, el };
}
