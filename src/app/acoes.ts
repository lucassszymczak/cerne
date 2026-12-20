// Ações que gravam: sempre pelo Sync (aparelho primeiro, depois o servidor).
import type { Sync } from "../dados/sync";
import type { Area, Dia, Missao, Projeto } from "../jogo";

export const novoId = () => crypto.randomUUID();
const agoraIso = () => new Date().toISOString();

export function anotar(sync: Sync, titulo: string, origem: "manual" | "atalho" = "manual") {
  const t = titulo.trim();
  if (!t) return null;
  return sync.gravar("missoes", { id: novoId(), titulo: t, status: "entrada", origem });
}

/**
 * Põe a missão na posição do Top 3 do dia (ou tira, com posição null).
 * Se outra missão ocupa a posição, as duas trocam de lugar. A missão que sai
 * passa primeiro por "sem posição", para o banco nunca ver duas missões na
 * mesma posição.
 */
export async function moverNoTop3(sync: Sync, missoes: Missao[], missaoId: string, dia: Dia, posicao: number | null) {
  const m = missoes.find((x) => x.id === missaoId);
  if (!m) return;
  const anterior = m.data_planejada === dia ? (m.posicao_top3 ?? null) : null;
  if (anterior === posicao && m.data_planejada === dia) return;
  const ocupante = posicao
    ? missoes.find((x) => x.id !== missaoId && x.data_planejada === dia && x.posicao_top3 === posicao && x.status !== "arquivada")
    : undefined;

  if (ocupante) {
    // a missão que se move sai da posição antiga primeiro
    if (anterior) await sync.gravar("missoes", { id: m.id, posicao_top3: null }, { passoIntermediario: true });
    await sync.gravar("missoes", { id: ocupante.id, posicao_top3: anterior });
  }
  await sync.gravar("missoes", {
    id: m.id,
    data_planejada: dia,
    posicao_top3: posicao,
    status: m.status === "entrada" ? "aberta" : m.status,
  });
}

/** Primeira posição livre do Top 3 no dia (ou null se está cheio). */
export function posicaoLivre(missoes: Missao[], dia: Dia): number | null {
  const usadas = new Set(missoes.filter((x) => x.data_planejada === dia && x.status !== "arquivada").map((x) => x.posicao_top3));
  return [1, 2, 3].find((p) => !usadas.has(p)) ?? null;
}

export function concluirMissao(sync: Sync, id: string, feita: boolean) {
  return sync.gravar("missoes", feita ? { id, status: "feita", feita_em: agoraIso() } : { id, status: "aberta", feita_em: null });
}

export type Destino =
  | { tipo: "top3"; dia: Dia }
  | { tipo: "dia"; dia: Dia }
  | { tipo: "projeto"; projetoId: string }
  | { tipo: "fila" }
  | { tipo: "apagar" };

/** Triagem da caixa de entrada: a área e o destino. */
export async function triar(sync: Sync, missoes: Missao[], projetos: Projeto[], m: Missao, area: Area | null, destino: Destino) {
  switch (destino.tipo) {
    case "apagar":
      return sync.apagar("missoes", m.id);
    case "fila":
      // ideia sem largada: vira um projeto na fila de ideias
      await sync.gravar("projetos", { id: novoId(), nome: m.titulo, area, status: "fila" });
      return sync.apagar("missoes", m.id);
    case "projeto": {
      const p = projetos.find((x) => x.id === destino.projetoId);
      return sync.gravar("missoes", { id: m.id, status: "aberta", projeto_id: destino.projetoId, area: p?.area ?? area });
    }
    case "dia":
      return sync.gravar("missoes", { id: m.id, status: "aberta", area, data_planejada: destino.dia, posicao_top3: null });
    case "top3": {
      await sync.gravar("missoes", { id: m.id, area });
      const pos = posicaoLivre(missoes, destino.dia);
      return moverNoTop3(sync, [...missoes.filter((x) => x.id !== m.id), { ...m, area }], m.id, destino.dia, pos);
    }
  }
}

export interface Largada {
  nome: string;
  area: Area;
  objetivo: string;
  dataFim: Dia;
  entregaMinima: string;
  fases: string[];
  primeiraAcao: string;
}

/**
 * Ritual de largada: o projeto nasce ativo com as fases, e a primeira ação vira
 * missão de hoje. Se vier da fila de ideias, a ideia é promovida.
 */
export async function largar(sync: Sync, l: Largada, hoje: Dia, ideiaId?: string) {
  const id = ideiaId ?? novoId();
  await sync.gravar("projetos", {
    id, nome: l.nome.trim(), area: l.area, objetivo: l.objetivo.trim(), data_fim: l.dataFim,
    entrega_minima: l.entregaMinima.trim(), primeira_acao: l.primeiraAcao.trim(), status: "ativo",
  });
  const fases = l.fases.map((t) => t.trim()).filter(Boolean);
  for (const [i, titulo] of fases.entries()) {
    await sync.gravar("fases", { id: novoId(), projeto_id: id, ordem: i + 1, titulo });
  }
  await sync.gravar("missoes", {
    id: novoId(), titulo: l.primeiraAcao.trim(), area: l.area, status: "aberta", data_planejada: hoje, projeto_id: id, origem: "manual",
  });
  return id;
}

export const concluirFase = (sync: Sync, faseId: string, feita: boolean) =>
  sync.gravar("fases", { id: faseId, concluida_em: feita ? agoraIso() : null });

export const concluirProjeto = (sync: Sync, projetoId: string, aprendizado: string) =>
  sync.gravar("projetos", { id: projetoId, status: "concluido", aprendizado: aprendizado.trim(), concluido_em: agoraIso() });

/** Arquivar libera a vaga, sem XP. */
export const arquivarProjeto = (sync: Sync, projetoId: string) => sync.gravar("projetos", { id: projetoId, status: "arquivado" });

export const LIMITE_ATIVOS = 3;
export const vagasLivres = (projetos: Projeto[]) => Math.max(0, LIMITE_ATIVOS - projetos.filter((p) => p.status === "ativo").length);
