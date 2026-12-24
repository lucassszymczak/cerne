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

// ---------- Dinheiro (Etapa 8e) ----------

const MESES_PT = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const primeiroDoMes = (dia: Dia) => dia.slice(0, 8) + "01";
const fimDoMes = (mes01: Dia) => `${mes01.slice(0, 8)}${pad(ultimoDiaDoMes(+mes01.slice(0, 4), +mes01.slice(5, 7)))}`;
const proximoMes = (mes01: Dia) => somarDias(fimDoMes(mes01), 1);

export interface LancamentoDinheiro { mes: string; guardado: number | string }

/** O lançamento de um mês (dia 1) pode ser feito ou corrigido até o fim do mês seguinte, e nunca antes do mês. */
export function podeLancar(mes: Dia, hoje: Dia) {
  const m = primeiroDoMes(mes);
  return m <= primeiroDoMes(hoje) && hoje <= fimDoMes(proximoMes(m));
}

/** Meses que aceitam lançamento hoje: o anterior (dentro do prazo) e o atual. */
export const mesesParaLancar = (hoje: Dia): Dia[] => [somarDias(primeiroDoMes(hoje), -1).slice(0, 8) + "01", primeiroDoMes(hoje)];

export interface PlanoDinheiro {
  guardado: number;
  faltam: number;
  /** % da meta, sem passar de 100. */
  pct: number;
  /** Meses que restam para o ritmo (null quando o ano acabou). */
  meses: number;
  /** R$ por mês nos meses que restam, arredondado para o real mais próximo. */
  porMes: number | null;
  /** "de fevereiro a dezembro" */
  periodo: string | null;
}

/**
 * Quanto falta e quanto por mês. N conta os meses depois do atual se o mês atual já tem
 * lançamento, ou incluindo o atual se ainda não tem.
 */
export function planoDinheiro(alvo: number, lancamentos: LancamentoDinheiro[], hoje: Dia): PlanoDinheiro {
  const ano = hoje.slice(0, 4);
  const doAno = lancamentos.filter((l) => l.mes.slice(0, 4) === ano);
  const guardado = doAno.reduce((s, l) => s + (Number(l.guardado) || 0), 0);
  const faltam = Math.max(0, alvo - guardado);
  const m = +hoje.slice(5, 7);
  const temEste = doAno.some((l) => l.mes.slice(0, 7) === hoje.slice(0, 7));
  const primeiro = temEste ? m + 1 : m;
  const meses = Math.max(0, 13 - primeiro);
  const porMes = meses > 0 && faltam > 0 ? Math.round(faltam / meses) : meses > 0 ? 0 : null;
  const periodo = meses > 1 ? `de ${MESES_PT[primeiro - 1]} a dezembro` : meses === 1 ? `em ${MESES_PT[primeiro - 1]}` : null;
  return { guardado, faltam, pct: alvo > 0 ? Math.min(100, (guardado / alvo) * 100) : 0, meses, porMes, periodo };
}

/** Valor guardado em cada mês do ano (12 posições; null onde não há lançamento). */
export function dinheiroMesAMes(lancamentos: LancamentoDinheiro[], ano: number): Array<number | null> {
  return Array.from({ length: 12 }, (_, i) => {
    const l = lancamentos.find((x) => x.mes.slice(0, 7) === `${ano}-${pad(i + 1)}`);
    return l ? Number(l.guardado) || 0 : null;
  });
}

/** Meses lançados que a leitura do dinheiro precisa. */
export const MESES_PARA_LEITURA_DINHEIRO = 3;
export const FRASE_POUCOS_MESES = "Com mais uns meses de lançamento, aparece aqui o que os seus dados mostram.";

/** Só descreve: a média dos meses lançados e o maior mês. */
export function leituraDoDinheiro(lancamentos: LancamentoDinheiro[], ano: number): string {
  const v = dinheiroMesAMes(lancamentos, ano).map((x, i) => ({ x, i })).filter((y) => y.x != null) as Array<{ x: number; i: number }>;
  if (v.length < MESES_PARA_LEITURA_DINHEIRO) return FRASE_POUCOS_MESES;
  const media = Math.round(v.reduce((s, y) => s + y.x, 0) / v.length);
  const maior = v.reduce((a, b) => (b.x > a.x ? b : a));
  const real = (n: number) => `R$ ${n.toLocaleString("pt-BR")}`;
  return `Você guardou em média ${real(media)} por mês nos ${v.length} meses lançados. O maior foi ${MESES_PT[maior.i]} (${real(Math.round(maior.x))}).`;
}

// ---------- Revisão do mês (Etapa 8e) ----------

export interface NotasRevisao { deu_certo?: string; travou?: string; repetir?: string; nota?: number | null }

/** Só a revisão do mês da janela aberta se edita; as outras ficam para ler. */
export const revisaoEditavel = (mes: Dia, hoje: Dia) => {
  const j = janelaDaRevisao(hoje);
  return j.aberta && j.mes === primeiroDoMes(mes);
};
