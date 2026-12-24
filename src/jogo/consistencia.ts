// Consistência do mês (Etapa 8d): a grade de cartão por dia, a % de cada cartão e de
// cada dia, e a leitura do mês. Descreve, nunca cobra; nada conta dias seguidos.
import type { Dia } from "./tipos";
import { somarDias } from "./datas";
import { desdeDoCartao, valorNoDia, type Cartao, type DadosCartao } from "./cartoes";

/** cheio: completa ou meta batida · meio: mínima · vazio: não feito · hoje (tracejado) · futuro · antes de o cartão existir. */
export type EstadoCelula = "cheio" | "meio" | "vazio" | "hoje" | "futuro" | "antes";

export const LIMIAR_DIA_FORTE = 80;
/** Dias completos que a leitura do mês precisa. */
export const DIAS_PARA_LEITURA_DO_MES = 7;

export const diasDoMes = (mes: string): Dia[] => {
  const out: Dia[] = [];
  for (let d = `${mes}-01`; d.startsWith(mes); d = somarDias(d, 1)) out.push(d);
  return out;
};

export interface LinhaConsistencia {
  cartao: Cartao;
  celulas: Array<{ dia: Dia; estado: EstadoCelula }>;
  /** Dias feitos ÷ dias em que o cartão existia, só com dias completos (até ontem). null se não existia em nenhum. */
  pct: number | null;
  feitos: number;
  contados: number;
}

export interface ConsistenciaDoMes {
  mes: string;
  linhas: LinhaConsistencia[];
  /** % de cada dia completo do mês (cartões feitos ÷ cartões que existiam); null sem cartões. */
  porDia: Array<{ dia: Dia; pct: number | null }>;
  /** Média das % dos cartões. */
  media: number | null;
  diasFortes: number;
  diasContados: number;
}

/**
 * O mês de `mes` (aaaa-mm) visto em `hoje`. Os dias contados são os dias completos:
 * no mês corrente, até ontem; nos meses passados, todos.
 */
export function consistenciaDoMes(cartoes: Cartao[], d: DadosCartao, mes: string, hoje: Dia): ConsistenciaDoMes {
  const dias = diasDoMes(mes);
  const desde = new Map(cartoes.map((c) => [c.id, desdeDoCartao(c, d.registros)]));
  const existe = (c: Cartao, dia: Dia, v: { existe: boolean }) => v.existe && (desde.get(c.id) ?? "9999") <= dia;
  const linhas: LinhaConsistencia[] = cartoes.map((c) => {
    let feitos = 0, contados = 0;
    const celulas = dias.map((dia) => {
      if (dia > hoje) return { dia, estado: "futuro" as const };
      const v = valorNoDia(c, d, dia);
      if (!existe(c, dia, v)) return { dia, estado: "antes" as const };
      if (dia < hoje) { contados++; if (v.feito) feitos++; }
      const estado: EstadoCelula = v.feito === "completa" ? "cheio" : v.feito === "minima" ? "meio" : dia === hoje ? "hoje" : "vazio";
      return { dia, estado };
    });
    return { cartao: c, celulas, feitos, contados, pct: contados ? (feitos / contados) * 100 : null };
  });
  const porDia = dias.filter((dia) => dia < hoje).map((dia, i) => {
    let feitos = 0, existem = 0;
    for (const l of linhas) {
      const e = l.celulas[i].estado;
      if (e === "antes") continue;
      existem++;
      if (e === "cheio" || e === "meio") feitos++;
    }
    return { dia, pct: existem ? (feitos / existem) * 100 : null };
  });
  const comPct = linhas.filter((l) => l.pct != null);
  const media = comPct.length ? comPct.reduce((s, l) => s + l.pct!, 0) / comPct.length : null;
  const contados = porDia.filter((x) => x.pct != null);
  return { mes, linhas, porDia, media, diasFortes: contados.filter((x) => x.pct! >= LIMIAR_DIA_FORTE).length, diasContados: contados.length };
}

/** % de cada dia do mês (para os números embaixo dos dias no calendário). */
export const pctDoDia = (c: ConsistenciaDoMes, dia: Dia) => c.porDia.find((x) => x.dia === dia)?.pct ?? null;

/**
 * % dos cartões feitos num dia do mês, contando também hoje (parcial, até agora).
 * Dia futuro: null. Mesma conta de `porDia`: feito é a completa ou a mínima.
 */
export function pctNoDia(c: ConsistenciaDoMes, dia: Dia): number | null {
  let feitos = 0, existem = 0;
  for (const l of c.linhas) {
    const e = l.celulas.find((x) => x.dia === dia)?.estado;
    if (!e || e === "antes" || e === "futuro") continue;
    existem++;
    if (e === "cheio" || e === "meio") feitos++;
  }
  return existem ? (feitos / existem) * 100 : null;
}

const pctTxt = (x: number) => `${Math.floor(x + 1e-9)}%`;

/** "Oração é o cartão mais firme do mês (95%). Foco é o que mais oscila (55%)." */
export function leituraDoMes(c: ConsistenciaDoMes): string | null {
  if (c.diasContados < DIAS_PARA_LEITURA_DO_MES) return null;
  const linhas = c.linhas.filter((l) => l.pct != null);
  if (linhas.length === 0) return null;
  const ordenadas = [...linhas].sort((a, b) => b.pct! - a.pct! || a.cartao.nome.localeCompare(b.cartao.nome, "pt-BR"));
  const firme = ordenadas[0], oscila = ordenadas[ordenadas.length - 1];
  if (linhas.length === 1 || firme.pct === oscila.pct) return `${firme.cartao.nome} ficou em ${pctTxt(firme.pct!)} dos dias do mês.`;
  return `${firme.cartao.nome} é o cartão mais firme do mês (${pctTxt(firme.pct!)}). ${oscila.cartao.nome} é o que mais oscila (${pctTxt(oscila.pct!)}).`;
}

/** % de cada cartão neste mês e no anterior (null onde o cartão não existia). */
export function comparacaoDeMeses(atual: ConsistenciaDoMes, anterior: ConsistenciaDoMes) {
  return atual.linhas.map((l) => ({
    cartao: l.cartao, atual: l.pct, anterior: anterior.linhas.find((x) => x.cartao.id === l.cartao.id)?.pct ?? null,
  }));
}

export const mesAnterior = (mes: string) => somarDias(`${mes}-01`, -1).slice(0, 7);
