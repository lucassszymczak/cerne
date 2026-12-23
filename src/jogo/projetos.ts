// Edição de projeto (Etapa 7c): fases de 2 a 6, a fase concluída fica como está
// (rendeu +10 XP), a área trava depois da primeira fase concluída, reativar
// respeita as 3 vagas e reabrir um concluído só dentro do prazo de correção.
import { diaLocal } from "./datas";
import { FRASES_TRAVA, podeCorrigir, type Correcao } from "./correcao";
import type { Bau, Dia, Projeto } from "./tipos";

export const FASES_MINIMAS = 2;
export const FASES_MAXIMAS = 6;
export const LIMITE_PROJETOS_ATIVOS = 3;

export interface FaseEdicao { id: string; ordem: number; concluida_em?: string | null }

const ordenar = <F extends FaseEdicao>(fases: F[]) => [...fases].sort((a, b) => a.ordem - b.ordem);

/** A área do projeto trava depois da primeira fase concluída. */
export const areaTravada = (fases: FaseEdicao[]): Correcao =>
  fases.some((f) => f.concluida_em) ? { pode: false, motivo: FRASES_TRAVA.areaDoProjeto } : { pode: true };

export const podeAdicionarFase = (fases: FaseEdicao[]) => fases.length < FASES_MAXIMAS;

/** Só sai fase não concluída, e o projeto fica com pelo menos 2. */
export function podeTirarFase(fases: FaseEdicao[], id: string) {
  const f = fases.find((x) => x.id === id);
  return !!f && !f.concluida_em && fases.length > FASES_MINIMAS;
}

/**
 * Sobe (-1) ou desce (+1) uma fase não concluída, trocando com a vizinha. A
 * troca só acontece entre fases não concluídas. Devolve as novas ordens (só as
 * que mudam) ou null se não dá.
 */
export function moverFase(fases: FaseEdicao[], id: string, d: -1 | 1): Array<{ id: string; ordem: number }> | null {
  const lista = ordenar(fases);
  const i = lista.findIndex((x) => x.id === id);
  const a = lista[i], b = lista[i + d];
  if (!a || !b || a.concluida_em || b.concluida_em) return null;
  return [{ id: a.id, ordem: b.ordem }, { id: b.id, ordem: a.ordem }];
}

/** Ordens de 1 a n, na mesma sequência (depois de tirar uma fase). */
export function renumerar(fases: FaseEdicao[]): Array<{ id: string; ordem: number }> {
  return ordenar(fases).map((f, i) => ({ id: f.id, ordem: i + 1 })).filter((x, i) => ordenar(fases)[i].ordem !== x.ordem);
}

const vagas = (projetos: Pick<Projeto, "status">[]) =>
  Math.max(0, LIMITE_PROJETOS_ATIVOS - projetos.filter((p) => p.status === "ativo").length);

/** Projeto arquivado volta a ativo só se houver vaga. */
export function podeReativar(p: Pick<Projeto, "status">, projetos: Pick<Projeto, "status">[]): Correcao {
  if (p.status !== "arquivado") return { pode: false };
  return vagas(projetos) > 0 ? { pode: true } : { pode: false, motivo: FRASES_TRAVA.semVaga };
}

/** Projeto concluído reabre só no prazo de correção (hoje e ontem) e com vaga. */
export function podeReabrirProjeto(
  p: Pick<Projeto, "status" | "concluido_em">, projetos: Pick<Projeto, "status">[], hoje: Dia, baus: Pick<Bau, "rodada" | "aberto_em">[],
): Correcao {
  if (p.status !== "concluido" || !p.concluido_em) return { pode: false };
  const prazo = podeCorrigir(diaLocal(p.concluido_em), hoje, baus);
  if (!prazo.pode) return prazo;
  return vagas(projetos) > 0 ? { pode: true } : { pode: false, motivo: FRASES_TRAVA.semVaga };
}
