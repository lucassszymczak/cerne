// Novo Cerne: o anel do dia. Média simples dos cartões do Hoje e das missões do Top 3,
// todos com o mesmo peso. É só informação: não muda dia vencido, XP nem ouro.
import { FRASE_POUCOS_DADOS, leituraDosDados, valorNoDia, type Cartao, type DadosCartao } from "./cartoes";
import type { Dia, Missao } from "./tipos";

export interface AnelDoDia { pct: number; faltam: number; total: number }

/** Valor de um cartão no dia, de 0 a 1. */
export function valorDoItem(c: Cartao, d: DadosCartao, dia: Dia, diaDificil: boolean): number | null {
  const v = valorNoDia(c, d, dia);
  if (!v.existe) return null;
  if (c.tipo === "simnao" || c.tipo === "evitar") return v.feito ? 1 : 0;
  // quantidade, sono e foco: valor ÷ meta, até 1 (em dia difícil, a meta é a mínima, quando houver)
  const meta = diaDificil && v.minima != null && v.minima > 0 ? v.minima : v.meta;
  if (!meta || meta <= 0) return v.feito ? 1 : 0;
  return Math.max(0, Math.min(1, v.valor / meta));
}

export function anelDoDia(cartoes: Cartao[], dados: DadosCartao, top3: Array<Missao | null>, hoje: Dia, diaDificil = false): AnelDoDia {
  const valores: number[] = [];
  for (const c of cartoes) {
    const v = valorDoItem(c, dados, hoje, diaDificil);
    if (v != null) valores.push(v);
  }
  for (const m of top3) if (m) valores.push(m.status === "feita" ? 1 : 0);
  const total = valores.length;
  if (total === 0) return { pct: 0, faltam: 0, total: 0 };
  const soma = valores.reduce((s, v) => s + v, 0);
  return { pct: Math.round((soma / total) * 100), faltam: valores.filter((v) => v < 1).length, total };
}

/** A frase do topo do Hoje. */
export function fraseDoAnel({ pct, faltam, total }: AnelDoDia): string {
  if (total === 0) return "Escolha seu Top 3.";
  if (faltam === 0) return "Dia completo.";
  const falta = faltam === 1 ? "Falta 1." : `Faltam ${faltam}.`;
  if (pct === 0) return `Dia novo. ${falta}`;
  if (pct < 50) return `Em movimento. ${falta}`;
  if (pct === 50) return `Metade do dia. ${falta}`;
  return `Passou da metade. ${falta}`;
}

/**
 * Opacidade das duas luzes da paisagem sobre a noite (que fica embaixo, sempre).
 * O dia já começa com luz: o amanhecer fica inteiro desde 0%, e a luz do dia vai de
 * 0,45 em 0% a 1 em 100%. A paisagem clareia conforme o dia avança.
 */
export function luzesDaPaisagem(pct: number) {
  const lim = (x: number) => Math.max(0, Math.min(1, x));
  return { amanhecer: 1, por: lim(.45 + (pct / 100) * .55) };
}

/** A frase ao lado do anel: a leitura do Sono; sem dados, a de outro cartão; senão, a padrão. */
export function leituraDoHoje(cartoes: Cartao[], todos: Cartao[], d: DadosCartao, hoje: Dia): string {
  const ordem = [...cartoes.filter((c) => c.tipo === "sono"), ...cartoes.filter((c) => c.tipo !== "sono")];
  for (const c of ordem) {
    const f = leituraDosDados(c, todos, d, hoje);
    if (f && f !== FRASE_POUCOS_DADOS) return f;
  }
  return FRASE_POUCOS_DADOS;
}

/** % do anel em cada dia do ano até hoje (para a barra do ano). Dia difícil só vale hoje. */
export function anelDoAno(cartoes: Cartao[], dados: DadosCartao, top3DoDia: (dia: Dia) => Array<Missao | null>, hoje: Dia, diaDificil = false): number[] {
  const lista: number[] = [];
  const ano = hoje.slice(0, 4);
  for (let d = new Date(`${ano}-01-01T12:00:00Z`); ; d.setUTCDate(d.getUTCDate() + 1)) {
    const dia = d.toISOString().slice(0, 10);
    if (dia > hoje) break;
    lista.push(anelDoDia(cartoes, dados, top3DoDia(dia), dia, dia === hoje && diaDificil).pct);
  }
  return lista;
}

/** Acordar e deitar a partir das horas de sono: mantém o acordar e calcula o deitar. */
export function deitarPelasHoras(acordou: string, minutos: number): string {
  const [h, m] = acordou.split(":").map(Number);
  let t = (h * 60 + m - Math.round(minutos)) % 1440;
  if (t < 0) t += 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}
