// Indicador discreto: "Sincronizado há 2 min" ou "Sem internet: N alterações aguardando".
import { useEffect, useState } from "react";
import type { EstadoSync } from "../dados/sync";

export function textoSync(e: EstadoSync, agora = Date.now()): string {
  if (!e.online && e.pendentes > 0)
    return `Sem internet: ${e.pendentes} ${e.pendentes === 1 ? "alteração aguardando" : "alterações aguardando"}`;
  if (!e.online) return "Sem internet";
  if (e.enviando || e.pendentes > 0) return "Sincronizando";
  if (!e.ultimaSync) return "Ainda não sincronizado";
  const min = Math.floor((agora - Date.parse(e.ultimaSync)) / 60_000);
  if (min < 1) return "Sincronizado agora";
  if (min < 60) return `Sincronizado há ${min} min`;
  const h = Math.floor(min / 60);
  return h < 24 ? `Sincronizado há ${h} h` : `Sincronizado há ${Math.floor(h / 24)} d`;
}

export function IndicadorSync({ estado }: { estado: EstadoSync | null }) {
  const [, setTique] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTique((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);
  if (!estado) return null;
  return (
    <span className="legenda" role="status" aria-live="polite">
      {textoSync(estado)}
      {estado.rejeitadas > 0 && ` · ${estado.rejeitadas} recusada${estado.rejeitadas === 1 ? "" : "s"} pelo servidor`}
    </span>
  );
}
