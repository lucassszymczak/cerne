// Planner (Etapa 8): regras puras que não dependem do jogo.
import { somarDias } from "./datas";
import type { Dia } from "./tipos";

const ultimoDiaDoMes = (ano: number, mes: number) => new Date(Date.UTC(ano, mes, 0)).getUTCDate();
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Revisão do mês: aberta nos 2 últimos dias do mês e nos 5 primeiros do seguinte.
 * Devolve o mês revisado (dia 1) e, fora da janela, o dia em que a próxima abre.
 */
export function janelaDaRevisao(hoje: Dia): { aberta: boolean; mes: Dia; abreEm: Dia } {
  const ano = +hoje.slice(0, 4), mes = +hoje.slice(5, 7), dia = +hoje.slice(8, 10);
  const ult = ultimoDiaDoMes(ano, mes);
  const esteMes = `${ano}-${pad(mes)}-01`;
  const mesPassado = somarDias(esteMes, -1).slice(0, 8) + "01";
  const abreEsteMes = `${ano}-${pad(mes)}-${pad(ult - 1)}`;
  if (dia <= 5) return { aberta: true, mes: mesPassado, abreEm: somarDias(mesPassado, ultimoDiaDoMes(+mesPassado.slice(0, 4), +mesPassado.slice(5, 7)) - 2) };
  if (dia >= ult - 1) return { aberta: true, mes: esteMes, abreEm: abreEsteMes };
  return { aberta: false, mes: esteMes, abreEm: abreEsteMes };
}
