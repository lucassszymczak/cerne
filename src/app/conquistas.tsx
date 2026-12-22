// Marcos do passe: ao serem liberados, viram conquista (nome e data) e
// mostram o aviso com confete. O álbum que reúne as conquistas chega na Janela 2.
import { useEffect } from "react";
import { useEstadoSync, useSessao } from "./sessao";
import { registrarConquista } from "./acoes";
import { useCelebrar } from "../ui/Celebrar";
import { OURO_DO_MARCO } from "../jogo";
import type { Jogo } from "./dados";

export const chaveDoMarco = (temporada: number, semana: number) => `t${temporada}-marco-${semana}`;

export function VigiaConquistas({ jogo }: { jogo: Jogo }) {
  const { sync } = useSessao();
  const celebrar = useCelebrar();
  // só depois de ouvir o servidor: num aparelho novo, a conquista pode estar a caminho
  const ouviu = !!useEstadoSync(sync)?.ultimaSync;
  const liberados = jogo.preTemporada ? [] : jogo.passe.filter((m) => m.liberado).map((m) => m.semana);
  const chave = liberados.join(",");
  useEffect(() => {
    if (!sync || !chave || !ouviu) return;
    let vivo = true;
    void (async () => {
      for (const sem of chave.split(",").map(Number)) {
        const k = chaveDoMarco(jogo.temporada.numero, sem);
        if (jogo.conquistas.some((c) => c.chave === k)) continue;
        const real = jogo.passe.find((m) => m.semana === sem)?.semanaReal ?? sem;
        const nome = sem === 12 ? "Prêmio da temporada liberado" : `Marco da semana ${real}`;
        const nova = await registrarConquista(sync, k, nome);
        const marco = jogo.marcos.find((m) => m.semana === sem);
        if (marco && !marco.liberado_em) await sync.gravar("marcos", { id: marco.id, liberado_em: new Date().toISOString() });
        if (nova && vivo) celebrar({ titulo: nome, texto: OURO_DO_MARCO[sem] ? `+${OURO_DO_MARCO[sem]} ouro e uma conquista.` : marco?.recompensa });
      }
    })();
    return () => { vivo = false; };
  }, [sync, chave, ouviu]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
