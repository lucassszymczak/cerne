// Datas: fuso America/Sao_Paulo e semana de domingo a sábado (nunca a ISO).
import { addDays, differenceInCalendarDays, format, parseISO, startOfWeek } from "date-fns";
import type { Dia } from "./tipos";

export const FUSO = "America/Sao_Paulo";

const formatoDia = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" });

/** O dia (em São Paulo) de um instante. */
export function diaLocal(instante: string | Date): Dia {
  return formatoDia.format(typeof instante === "string" ? new Date(instante) : instante);
}

const d = (dia: Dia) => parseISO(dia);
const f = (data: Date): Dia => format(data, "yyyy-MM-dd");

export const somarDias = (dia: Dia, n: number): Dia => f(addDays(d(dia), n));
export const diasEntre = (de: Dia, ate: Dia): number => differenceInCalendarDays(d(ate), d(de));

/** O domingo que abre a semana do dia. */
export const domingoDe = (dia: Dia): Dia => f(startOfWeek(d(dia), { weekStartsOn: 0 }));

/** Os 7 dias da semana que começa no domingo dado. */
export const diasDaSemana = (domingo: Dia): Dia[] => Array.from({ length: 7 }, (_, i) => somarDias(domingo, i));

/** "aaaa-mm" do dia. */
export const mesDe = (dia: Dia) => dia.slice(0, 7);
