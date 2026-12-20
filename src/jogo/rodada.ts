// Rodada (semana de domingo a sábado) e a árvore que ela planta.
import { diasDaSemana } from "./datas";
import { diaVencido } from "./dia";
import { domingoDaRodada, ehSemanaLeve, metaDaRodada, RODADAS_POR_TEMPORADA, sabadoDaRodada } from "./temporada";
import type { Dia, Plantio, Registros, Temporada } from "./tipos";

export type StatusRodada = "futura" | "em_andamento" | "vencida" | "perdida";

export interface ResultadoRodada {
  rodada: number;
  domingo: Dia;
  sabado: Dia;
  leve: boolean;
  meta: number;
  /** Dias vencidos (o coringa conta), só até hoje. */
  diasVencidos: number;
  /** Para cada dia: vencido, não vencido ou futuro. */
  dias: Array<{ dia: Dia; estado: "vencido" | "nao_vencido" | "futuro" }>;
  status: StatusRodada;
  faltam: number;
}

export function resultadoDaRodada(t: Temporada, r: Registros, rodada: number, hoje: Dia): ResultadoRodada {
  const domingo = domingoDaRodada(t, rodada);
  const sabado = sabadoDaRodada(t, rodada);
  const meta = metaDaRodada(t, rodada);
  const dias = diasDaSemana(domingo).map((dia) => ({
    dia,
    estado: (dia > hoje ? "futuro" : diaVencido(r, dia) ? "vencido" : "nao_vencido") as "vencido" | "nao_vencido" | "futuro",
  }));
  const diasVencidos = dias.filter((d) => d.estado === "vencido").length;
  const status: StatusRodada =
    domingo > hoje ? "futura" : diasVencidos >= meta ? "vencida" : hoje > sabado ? "perdida" : "em_andamento";
  return { rodada, domingo, sabado, leve: ehSemanaLeve(t, rodada), meta, diasVencidos, dias, status, faltam: Math.max(0, meta - diasVencidos) };
}

export const resultadosDaTemporada = (t: Temporada, r: Registros, hoje: Dia) =>
  Array.from({ length: RODADAS_POR_TEMPORADA }, (_, i) => resultadoDaRodada(t, r, i + 1, hoje));

export const rodadasVencidas = (resultados: ResultadoRodada[]) => resultados.filter((x) => x.status === "vencida").length;

export type FaseArvore = "semente" | "broto" | "muda" | "arvore";

/**
 * Fase da árvore pelos dias vencidos da rodada (nunca guardada).
 * Normal: 0 semente, 1–2 broto, 3–4 muda, vencida árvore.
 * Semana leve (meta 3): 0 semente, 1 broto, 2 muda, 3 árvore.
 * Rodada encerrada sem vencer fica muda para sempre.
 */
export function faseDaArvore(res: Pick<ResultadoRodada, "diasVencidos" | "leve" | "status">): FaseArvore {
  if (res.status === "vencida") return "arvore";
  if (res.status === "perdida") return "muda";
  const n = res.diasVencidos;
  if (n === 0) return "semente";
  if (res.leve) return n === 1 ? "broto" : "muda";
  return n <= 2 ? "broto" : "muda";
}

/** Espécie da rodada: a escolhida; sem escolha, repete a última plantada antes dela. */
export function especieDaRodada(plantios: Plantio[], domingo: Dia): string | null {
  const exata = plantios.find((p) => p.rodada === domingo);
  if (exata) return exata.especie;
  const anteriores = plantios.filter((p) => p.rodada < domingo).sort((a, b) => a.rodada.localeCompare(b.rodada));
  return anteriores.at(-1)?.especie ?? null;
}
