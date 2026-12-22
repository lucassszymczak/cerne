// Porcentagem de cada rotina na semana (fim de rodada) e "N de 7".
import { diasDaSemana } from "./datas";
import { rotinaFeita } from "./dia";
import type { Dia, Registros, Rotina } from "./tipos";
import { rotinaNoDia } from "./versoes";

/** Cada dia conta pela versão da rotina naquele dia (quantidades daquele dia). */
export function rotinaNaSemana(r: Registros, rotina: Rotina, domingo: Dia) {
  const feitos = diasDaSemana(domingo).filter((dia) => {
    const v = rotinaNoDia(rotina, r.versoes, dia);
    return !!v && rotinaFeita(r, v, dia);
  }).length;
  return { feitos, de: 7, percentual: Math.round((feitos / 7) * 100) };
}
