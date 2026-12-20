// Porcentagem de cada rotina na semana (fim de rodada) e "N de 7".
import { diasDaSemana } from "./datas";
import { rotinaFeita } from "./dia";
import type { Dia, Registros, Rotina } from "./tipos";

export function rotinaNaSemana(r: Registros, rotina: Rotina, domingo: Dia) {
  const feitos = diasDaSemana(domingo).filter((dia) => rotinaFeita(r, rotina, dia)).length;
  return { feitos, de: 7, percentual: Math.round((feitos / 7) * 100) };
}
