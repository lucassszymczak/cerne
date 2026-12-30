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

/** O título do topo do Hoje (30/12): só a frase, sem o "Faltam N.", que vai na linha de baixo. */
export const tituloDoAnel = (a: AnelDoDia) => fraseDoAnel(a).replace(/\s*(Falta|Faltam) \d+\.$/, "");

/** A linha embaixo do título: "Faltam 5 de 9 no seu dia"; com tudo feito, "Tudo feito por hoje". */
export function faltamNoDia({ faltam, total }: AnelDoDia): string {
  if (total === 0) return "";
  if (faltam === 0) return "Tudo feito por hoje";
  return `${faltam === 1 ? "Falta" : "Faltam"} ${faltam} de ${total} no seu dia`;
}

/**
 * Luz da paisagem pela hora do relógio (decisão do Lucas, 30/12; substitui a luz pela % do dia).
 * Reta entre os pontos da tabela: `dia` é a opacidade da imagem do dia sobre o amanhecer,
 * `noite` puxa a cena para o azul-escuro e `quente` é o tom laranja do nascer e do pôr do sol.
 */
export const PONTOS_DA_LUZ: ReadonlyArray<readonly [hora: number, dia: number, noite: number, quente: number]> = [
  [0, 0, .9, 0], [5, 0, .62, 0], [6.5, 0, .2, .2], [8, .6, 0, 0], [10, 1, 0, 0], [15, 1, 0, 0],
  [17.5, .7, .06, .8], [18.75, .2, .3, 1], [20, 0, .66, .3], [21.5, 0, .86, 0], [24, 0, .9, 0],
];
export function luzDoRelogio(hora: number): { dia: number; noite: number; quente: number } {
  const h = ((hora % 24) + 24) % 24;
  let k = 0;
  while (k < PONTOS_DA_LUZ.length - 2 && PONTOS_DA_LUZ[k + 1][0] <= h) k++;
  const [h0, d0, n0, q0] = PONTOS_DA_LUZ[k], [h1, d1, n1, q1] = PONTOS_DA_LUZ[k + 1];
  const t = (h - h0) / (h1 - h0);
  const r = (a: number, b: number) => Math.round((a + (b - a) * t) * 1e4) / 1e4;
  return { dia: r(d0, d1), noite: r(n0, n1), quente: r(q0, q1) };
}

/** A hora em São Paulo, com minutos em fração (8h30 = 8,5). */
/** Só nos Campos (30/12): a foto do pôr do sol por cima da do dia, de 0 às 16h a 1 às 17h30, em reta; 1 dali em diante. */
export function porDoSolDosCampos(hora: number): number {
  const h = ((hora % 24) + 24) % 24;
  if (h <= 16) return 0;
  if (h >= 17.5) return 1;
  return Math.round(((h - 16) / 1.5) * 10000) / 10000;
}

export function horaEmSaoPaulo(agora: Date): number {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(agora);
  const n = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  return n("hour") + n("minute") / 60;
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
