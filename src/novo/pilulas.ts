// As pílulas do topo do Hoje: triagem, ritual da vez e revisão do mês.
import { janelaDaRevisao } from "../jogo";
import { rituaisDaVez } from "../telas/Rituais";
import type { Jogo } from "../app/dados";

/** Caixa de entrada, o ritual da vez e a revisão do mês. */
export function pilulasDoTopo(jogo: Jogo, ligado: boolean) {
  const lista: Array<{ para: string; nome: string }> = [];
  const entrada = jogo.missoes.filter((m) => m.status === "entrada").length;
  if (entrada > 0) lista.push({ para: "/missoes?ver=entrada", nome: `${entrada} para triar` });
  for (const { tipo, feito } of rituaisDaVez(jogo)) {
    if (feito) continue;
    const nome = tipo === "abertura" ? "Abrir o dia" : tipo === "fechamento" ? "Fechar o dia" : ligado ? "Fim de rodada" : "Revisão da semana";
    lista.push({ para: `/ritual/${tipo}`, nome });
  }
  const rev = janelaDaRevisao(jogo.hoje);
  if (rev.aberta && !jogo.rituais.some((x) => x.tipo === "mes" && x.chave === rev.mes && (x.notas as { nota?: number } | null)?.nota))
    lista.push({ para: "/revisao", nome: "Revisão do mês" });
  return lista;
}

