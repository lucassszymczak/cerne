// Novo Cerne: frase que vira compromisso (docs/novo-cerne.md, seção 10). Sem IA:
// só hora e dia escritos do jeito brasileiro. Puro: o "hoje" vem de fora.
import type { Dia } from "./tipos";
import { somarDias } from "./datas";

export type TipoFrase = "compromisso" | "missao" | "entrada";
export interface ItemFrase { titulo: string; tipo: TipoFrase; dia: Dia | null; hora: string | null }

const L = "\\p{L}";
const SEM_LETRA_ANTES = `(?<![${L}\\d])`, SEM_LETRA_DEPOIS = `(?![${L}\\d])`;
const palavra = (s: string) => new RegExp(`${SEM_LETRA_ANTES}(?:${s})${SEM_LETRA_DEPOIS}`, "iu");

// dom = 0 … sáb = 6
const SEMANA: [RegExp, number][] = [
  [palavra("dom(?:ingo)?"), 0],
  [palavra("seg(?:unda)?(?:-feira)?"), 1],
  [palavra("ter(?:ça|ca)?(?:-feira)?"), 2],
  [palavra("qua(?:rta)?(?:-feira)?"), 3],
  [palavra("qui(?:nta)?(?:-feira)?"), 4],
  [palavra("sex(?:ta)?(?:-feira)?"), 5],
  [palavra("s[áa]b(?:ado)?"), 6],
];
const HORA = new RegExp(`${SEM_LETRA_ANTES}(?:[àa]s\\s+)?(\\d{1,2})(?:h(\\d{2})?|:(\\d{2}))${SEM_LETRA_DEPOIS}`, "iu");
const DIA_N = palavra("dia\\s+(\\d{1,2})");
const HOJE = palavra("hoje");
const AMANHA = palavra("amanh[ãa]");
// palavras de ligação que sobram no fim ou no começo ("no", "às", "de")
const SOBRA = new RegExp(`^(?:(?:no|na|nos|nas|de|do|da|em|às|as|dia|para|pra|pro)\\s+)+|(?:\\s+(?:no|na|de|do|da|em|às|as|dia|para|pra|pro))+$`, "iu");

const diaDaSemana = (dia: Dia) => new Date(`${dia}T12:00:00Z`).getUTCDay();
const diasNoMes = (ano: number, mes: number) => new Date(Date.UTC(ano, mes, 0)).getUTCDate(); // mes 1–12

/** Dia N: neste mês; se já passou (ou não existe), no próximo mês em que existir. */
function diaDoMes(n: number, hoje: Dia): Dia | null {
  if (n < 1 || n > 31) return null;
  let ano = +hoje.slice(0, 4), mes = +hoje.slice(5, 7);
  if (n < +hoje.slice(8, 10)) mes++;
  for (let i = 0; i < 13; i++) {
    if (mes > 12) { mes = 1; ano++; }
    if (n <= diasNoMes(ano, mes)) return `${ano}-${String(mes).padStart(2, "0")}-${String(n).padStart(2, "0")}`;
    mes++;
  }
  return null;
}

/** Uma parte da frase: hora, dia e o que sobra vira o título. */
function entenderParte(parte: string, hoje: Dia): ItemFrase | null {
  let resto = ` ${parte} `;
  let hora: string | null = null, dia: Dia | null = null;
  const h = HORA.exec(resto);
  if (h) {
    const hh = +h[1], mm = +(h[2] ?? h[3] ?? 0);
    if (hh < 24 && mm < 60) { hora = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`; resto = resto.replace(h[0], " "); }
  }
  const tirar = (re: RegExp, valor: (m: RegExpExecArray) => Dia | null) => {
    if (dia) return;
    const m = re.exec(resto);
    if (!m) return;
    const v = valor(m);
    if (v) { dia = v; resto = resto.replace(m[0], " "); }
  };
  tirar(HOJE, () => hoje);
  tirar(AMANHA, () => somarDias(hoje, 1));
  tirar(DIA_N, (m) => diaDoMes(+m[1], hoje));
  for (const [re, d] of SEMANA) tirar(re, () => { const n = (d - diaDaSemana(hoje) + 7) % 7; return somarDias(hoje, n === 0 ? 7 : n); });
  let titulo = resto.replace(/\s+/g, " ").trim();
  for (let i = 0; i < 3; i++) titulo = titulo.replace(SOBRA, "").trim();
  if (!titulo) return null;
  titulo = titulo[0].toLocaleUpperCase("pt-BR") + titulo.slice(1);
  if (hora) return { titulo, tipo: "compromisso", dia: dia ?? hoje, hora };
  if (dia) return { titulo, tipo: "missao", dia, hora: null };
  return { titulo, tipo: "entrada", dia: null, hora: null };
}

/** Separa por vírgula, ponto e vírgula ou quebra de linha. */
export function entenderFrase(texto: string, hoje: Dia): ItemFrase[] {
  return texto.split(/[,;\n]+/).map((p) => p.trim()).filter(Boolean)
    .map((p) => entenderParte(p, hoje)).filter((x): x is ItemFrase => x != null);
}

const SEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
/** "ter, 5 jan" */
export const diaCurto = (dia: Dia) => `${SEM[diaDaSemana(dia)]}, ${+dia.slice(8, 10)} ${MES[+dia.slice(5, 7) - 1]}`;

/** O que o app mostra: "Dentista: ter, 5 jan, 16:00", "Ligar: ter, 5 jan", "Ligar pro pai: Caixa de entrada". */
export function resumoDaFrase(i: ItemFrase): string {
  if (i.tipo === "entrada") return `${i.titulo}: Caixa de entrada`;
  return `${i.titulo}: ${diaCurto(i.dia!)}${i.hora ? `, ${i.hora}` : ""}`;
}
