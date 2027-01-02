// Guarda o diário do dia sozinho, 0,8 s depois da última tecla e ao sair da tela (primeiro no aparelho).
import { useCallback, useEffect, useRef } from "react";
import { useSessao } from "../../app/sessao";
import { gravarDiario } from "../../app/acoes";
import type { Dia, NotaDiario } from "../../jogo";

export function useNotaDoDia(dia: Dia) {
  const { sync } = useSessao();
  const pendente = useRef<NotaDiario | null>(null);
  const relogio = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const gravar = useCallback(() => {
    clearTimeout(relogio.current);
    const n = pendente.current;
    pendente.current = null;
    if (n && sync) void gravarDiario(sync, dia, n);
  }, [sync, dia]);
  const guardar = useCallback((n: NotaDiario) => {
    pendente.current = n;
    clearTimeout(relogio.current);
    relogio.current = setTimeout(gravar, 800);
  }, [gravar]);
  /** Descarta o que está na fila: quem chama vai gravar por conta própria. */
  const parar = useCallback(() => { clearTimeout(relogio.current); pendente.current = null; }, []);
  useEffect(() => {
    const some = () => { if (document.visibilityState === "hidden") gravar(); };
    document.addEventListener("visibilitychange", some);
    return () => { document.removeEventListener("visibilitychange", some); gravar(); };
  }, [gravar]);
  return { guardar, parar };
}
