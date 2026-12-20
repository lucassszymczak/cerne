// Nomes e formatos em português (CLAUDE.md, Voz e texto).
import type { Area, Dia } from "../jogo";

export const NOME_AREA: Record<Area, string> = {
  trabalho: "Trabalho", conhecimento: "Conhecimento", financas: "Finanças", corpo: "Corpo",
  marido: "Marido", pai: "Pai", fe: "Fé", lazer: "Lazer",
};

const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const SEMANA_CURTA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const MESES_CURTOS = MESES.map((m) => m.slice(0, 3));

const partes = (dia: Dia) => {
  const [a, m, d] = dia.split("-").map(Number);
  return { a, m, d, sem: new Date(Date.UTC(a, m - 1, d)).getUTCDay() };
};

/** "quarta, 20 de janeiro" */
export const dataLonga = (dia: Dia) => {
  const p = partes(dia);
  return `${SEMANA[p.sem]}, ${p.d} de ${MESES[p.m - 1]}`;
};
/** "qua, 20 jan" */
export const dataCurta = (dia: Dia) => {
  const p = partes(dia);
  return `${SEMANA_CURTA[p.sem]}, ${p.d} ${MESES_CURTOS[p.m - 1]}`;
};
/** "31 jan" */
export const diaMes = (dia: Dia) => {
  const p = partes(dia);
  return `${p.d} ${MESES_CURTOS[p.m - 1]}`;
};
export const diaDaSemanaCurto = (dia: Dia) => SEMANA_CURTA[partes(dia).sem];
export const nomeDoMes = (dia: Dia) => MESES[partes(dia).m - 1];

/** Hora em São Paulo (0–23). */
export const horaLocal = (agora: Date) =>
  Number(new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", hourCycle: "h23" }).format(agora));

export const saudacao = (agora: Date) => {
  const h = horaLocal(agora);
  return h >= 5 && h < 12 ? "Bom dia" : h >= 12 && h < 18 ? "Boa tarde" : "Boa noite";
};

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
export const numero = (n: number) => n.toLocaleString("pt-BR");
