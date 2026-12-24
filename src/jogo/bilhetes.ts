// Janela 1 · J1b: bilhetes do Mural (regras puras, sem tela).
// Bilhete é o que você quer ver na parede; o que precisa ser feito vira missão.
import type { Area, Dia } from "./tipos";

export const CORES_BILHETE = ["amarelo", "kraft", "azul", "salvia"] as const;
export type CorBilhete = (typeof CORES_BILHETE)[number];
export const NOME_COR: Record<CorBilhete, string> = { amarelo: "Amarelo", kraft: "Kraft", azul: "Azul", salvia: "Sálvia" };

export type Nota = {
  id: string; titulo: string; texto?: string | null; cor: CorBilhete; area?: Area | null;
  data?: Dia | null; hora?: string | null; lembrar_em?: string | null; antecedencia_min?: number | null;
  fixada: boolean; posicao?: number | null; missao_id?: string | null; arquivada: boolean;
  criado_em?: string; atualizado_em?: string;
};
type MissaoMin = { id: string; status: string };

export type FiltroMural = "fixados" | "todos" | "concluidos";
export type OrdemMural = "proximos" | "recentes";

/** Concluído = a missão ligada foi feita. Bilhete sozinho nunca conclui. */
export const bilheteConcluido = (n: Nota, missoes: readonly MissaoMin[]) =>
  !!n.missao_id && missoes.some((m) => m.id === n.missao_id && m.status === "feita");

/**
 * O que aparece no Mural. Arquivados nunca. Fixados e Todos deixam de fora os concluídos
 * (eles saem da parede e ficam em Concluídos).
 */
export function bilhetesDoMural(notas: readonly Nota[], missoes: readonly MissaoMin[], filtro: FiltroMural, area: Area | null, ordem: OrdemMural): Nota[] {
  const lista = notas.filter((n) => {
    if (n.arquivada) return false;
    if (area && n.area !== area) return false;
    const feito = bilheteConcluido(n, missoes);
    if (filtro === "concluidos") return feito;
    if (feito) return false;
    return filtro === "todos" || n.fixada;
  });
  const quando = (n: Nota) => (n.data ? `${n.data}T${(n.hora ?? "99:99").slice(0, 5)}` : "9999");
  return lista.sort((a, b) =>
    ordem === "recentes"
      ? (b.criado_em ?? "").localeCompare(a.criado_em ?? "")
      : quando(a).localeCompare(quando(b)) || (a.posicao ?? 999) - (b.posicao ?? 999) || (b.criado_em ?? "").localeCompare(a.criado_em ?? ""));
}

/** Quantos fixados estão na parede (o número do filtro "Fixados · N"). */
export const contarFixados = (notas: readonly Nota[], missoes: readonly MissaoMin[]) =>
  notas.filter((n) => !n.arquivada && n.fixada && !bilheteConcluido(n, missoes)).length;

/** Bilhetes de um dia (Mês e Folha do dia), sem os arquivados; os fixados primeiro. */
export function bilhetesDoDia(notas: readonly Nota[], dia: Dia): Nota[] {
  return notas
    .filter((n) => !n.arquivada && n.data === dia)
    .sort((a, b) => Number(b.fixada) - Number(a.fixada) || (a.hora ?? "99").localeCompare(b.hora ?? "99") || (a.criado_em ?? "").localeCompare(b.criado_em ?? ""));
}

/**
 * "É uma tarefa" e "Virar missão": a missão leva título, área e hora do bilhete,
 * o dia do bilhete (ou hoje), status aberta e origem manual. O aviso vai para a missão.
 */
export function missaoDoBilhete(n: Pick<Nota, "titulo" | "area" | "data" | "hora" | "antecedencia_min">, hoje: Dia, id: string) {
  const hora = n.hora ? n.hora.slice(0, 5) : null;
  return {
    id, titulo: n.titulo.trim().slice(0, 200), area: n.area ?? null, data_planejada: n.data ?? hoje, hora,
    status: "aberta", origem: "manual", antecedencia_min: hora ? n.antecedencia_min ?? null : null,
  };
}

/** Inclinação do bilhete no mural (entre −2,5° e 2,5°), fixa para cada bilhete. */
export function inclinacao(id: string): number {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return [-2, 1.5, 2, -1.5, 1, -1, -2.5, 2.5][h % 8];
}
