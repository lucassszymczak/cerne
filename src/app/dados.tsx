// Lê o que está no aparelho e entrega às telas já calculado pelo motor.
import { useEffect, useMemo, useState } from "react";
import { useSessao } from "./sessao";
import type { Linha } from "../dados/tabelas";
import { TABELAS_LOCAIS, type TabelaLocal } from "../dados/local";
import {
  diaLocal, marcosDoPasse, rodadasDaTemporada, nivel, ouroDaTemporada, resultadosDaTemporada, rodadaDoDia, rodadasVencidas,
  statusDoDia, xpDoDia, xpDosDias, somarDias, diasEntre,
  type Area, type Bau, type Marco, type Rotina, type Missao, type Projeto, type Registros, type Resgate, type Temporada,
} from "../jogo";
import { MARCOS_PADRAO, T1_PADRAO } from "./padroes";
import type { Livro } from "../jogo/livros";
import { arvoresDaTemporada, estacaoDaCena } from "../floresta/cena";

type Tabelas = Record<TabelaLocal, Linha[]>;
const vazio = () => Object.fromEntries(TABELAS_LOCAIS.map((t) => [t, []])) as unknown as Tabelas;

/** Todas as tabelas do aparelho, relidas a cada mudança. */
export function useTabelas(): Tabelas | null {
  const { sync } = useSessao();
  const [tabelas, setTabelas] = useState<Tabelas | null>(null);
  useEffect(() => {
    if (!sync) return;
    let vivo = true;
    const ler = async () => {
      const t = vazio();
      for (const nome of TABELAS_LOCAIS) t[nome] = await sync.listar(nome);
      if (vivo) setTabelas(t);
    };
    void ler();
    const parar = sync.assinar(() => void ler());
    return () => {
      vivo = false;
      parar();
    };
  }, [sync]);
  return tabelas;
}

/** O dia de hoje em São Paulo; muda sozinho à meia-noite. */
export function useHoje() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return { agora, hoje: diaLocal(agora) };
}

export function useJogo() {
  const tabelas = useTabelas();
  const { agora, hoje } = useHoje();
  return useMemo(() => {
    if (!tabelas) return null;
    const temporada = (tabelas.temporadas[0] as unknown as Temporada | undefined) ?? T1_PADRAO;
    const marcos = tabelas.marcos.length ? (tabelas.marcos as unknown as Marco[]) : MARCOS_PADRAO;
    const r: Registros = {
      rotinas: tabelas.rotinas as never,
      versoes: tabelas.rotinas_versoes as never,
      registros: tabelas.rotinas_registro as never,
      missoes: tabelas.missoes as never,
      projetos: tabelas.projetos as never,
      fases: tabelas.fases as never,
      blocos: tabelas.blocos_foco as never,
      paginas: tabelas.paginas as never,
      coringas: tabelas.coringas as never,
    };
    const preTemporada = hoje < temporada.inicio;
    const rodada = rodadaDoDia(temporada, hoje);
    const resultados = resultadosDaTemporada(temporada, r, hoje);
    const vencidas = rodadasVencidas(resultados);
    const rodadasTotal = rodadasDaTemporada(temporada);
    const passe = marcosDoPasse(marcos, vencidas, rodadasTotal);
    const ate = hoje < temporada.fim ? hoje : temporada.fim;
    const diasTemporada = preTemporada ? [] : Array.from({ length: diasEntre(temporada.inicio, ate) + 1 }, (_, i) => somarDias(temporada.inicio, i));
    const xpTemporada = xpDosDias(r, diasTemporada);
    const ouro = ouroDaTemporada({
      temporada, registros: r, rodadasVencidas: vencidas,
      marcosLiberados: passe.filter((m) => m.liberado).map((m) => m.semana),
      baus: tabelas.baus as unknown as Bau[], resgates: tabelas.resgates as unknown as Resgate[], hoje,
    });
    return {
      agora, hoje, temporada, rodadasTotal, preTemporada, rodada, resultados, vencidas, passe, ouro,
      registros: r,
      tabelas,
      status: statusDoDia(r, hoje),
      xpHoje: xpDoDia(r, hoje),
      xpTemporada,
      nivel: nivel(xpTemporada.total),
      missoes: tabelas.missoes as unknown as (Missao & Linha & { titulo: string; notas?: string; origem?: string })[],
      projetos: tabelas.projetos as unknown as (Projeto & Linha & { nome: string; objetivo?: string; data_fim?: string; entrega_minima?: string; aprendizado?: string; meta_id?: string | null })[],
      fases: tabelas.fases as unknown as (Linha & { projeto_id: string; ordem: number; titulo: string; concluida_em?: string | null })[],
      rotinas: (tabelas.rotinas as unknown as RotinaApp[]).filter((x) => x.ativa),
      combos: tabelas.combos as unknown as (Linha & { nome: string; periodo: "manha" | "noite" })[],
      blocos: tabelas.blocos_foco as unknown as BlocoApp[],
      rituais: tabelas.rituais as unknown as (Linha & { tipo: string; chave: string; concluido_em?: string | null; notas?: unknown })[],
      paginas: tabelas.paginas as unknown as PaginaApp[],
      checkins: tabelas.checkins as unknown as (Linha & { data: string; humor?: number | null; energia?: number | null })[],
      preferencias: (tabelas.preferencias[0] ?? {}) as Partial<Preferencias>,
      configurado: tabelas.temporadas.length > 0,
      temporadaId: (tabelas.temporadas[0]?.id as string | undefined) ?? null,
      marcos: tabelas.marcos as unknown as MarcoApp[],
      plantios: tabelas.plantios as unknown as PlantioApp[],
      arvores: arvoresDaTemporada(resultados, tabelas.plantios as unknown as PlantioApp[], rodada),
      estacao: estacaoDaCena(rodada, rodadasTotal),
      baus: tabelas.baus as unknown as BauApp[],
      cupons: tabelas.cupons as unknown as CupomApp[],
      resgates: tabelas.resgates as unknown as ResgateApp[],
      lojaItens: tabelas.loja_itens as unknown as ItemLoja[],
      conquistas: tabelas.conquistas as unknown as (Linha & { chave: string; nome: string; ganha_em: string })[],
      coringas: tabelas.coringas as unknown as (Linha & { data_coberta: string; usado_em?: string })[],
      // Etapa 8 (planner)
      metas: (tabelas.metas as unknown as MetaApp[]).filter((m) => !m.arquivada),
      metasTemporada: tabelas.metas_temporada as unknown as (Linha & { temporada_id: string; meta_id: string })[],
      dinheiro: tabelas.dinheiro_meses as unknown as (Linha & { mes: string; guardado: number | string })[],
      // Novo Cerne
      avaliacoesVida: (tabelas.avaliacoes_vida ?? []) as unknown as (Linha & { mes: string; area: Area; nota: number })[],
      // Biblioteca
      livros: (tabelas.livros ?? []) as unknown as LivroApp[],
      metasLeitura: (tabelas.metas_leitura ?? []) as unknown as (Linha & { ano: number; livros: number })[],
    };
  }, [tabelas, hoje, agora]);
}

export type Jogo = NonNullable<ReturnType<typeof useJogo>>;

export type RotinaApp = Rotina & Linha & {
  nome: string; versao_completa: string; versao_minima: string; tipo?: "fazer" | "evitar" | null; criado_em?: string | null;
};
export type MetaApp = Linha & {
  ano: number; area: Area; titulo: string; contagem: "manual" | "rotina_dias" | "rotina_soma" | "foco_horas" | "dinheiro" | "projetos";
  rotina_id?: string | null; alvo: number | string; unidade?: string | null; progresso_manual: number | string; ordem?: number | null; arquivada: boolean;
};
export type BlocoApp = Linha & {
  inicio: string; termino_previsto: string; duracao: 45 | 90; area: Area; concluido: boolean; minutos_validos?: number | null;
  missao_id?: string | null; projeto_id?: string | null; rotina_id?: string | null;
};
export type PaginaApp = Linha & { data: string; texto: string; palavras: number; minutos_escrevendo?: number; area_xp?: Area | null; no_livro?: boolean };
export type LivroApp = Linha & Livro;
export interface Preferencias {
  som: boolean; tela_acesa_foco: boolean; som_fim_foco: boolean; duracao_foco: 45 | 90; meta_palavras: number; tema: string; reduzir_animacoes: boolean;
  escrever_efeitos: Record<string, boolean>;
  // Etapa 8
  modo_jogo: boolean; nome: string; cartoes_hoje: string[]; numeros_hoje: string[]; meta_foco_min: number;
  // Janela 1
  avisos: unknown; antecedencia_padrao_min: number;
  apex_ativo: boolean; apex_rotina_id: string | null; apex_desde: string | null; apex_ultima_busca: string | null;
  // Novo Cerne
  versao_app: "antigo" | "novo"; versao_agenda: "antiga" | "nova"; dia_dificil: string | null; fundo?: string | null;
  livro_titulo?: string | null;
}
export type MarcoApp = Linha & Marco & { temporada_id: string; recompensa: string; recompensa_minima?: string | null };
export type PlantioApp = Linha & { temporada_id: string; rodada: string; especie: string; variacao: number; escolhida_em?: string };
export type BauApp = Linha & Bau;
export type CupomApp = Linha & { id: string; bau_id: string; desconto: number; valido_ate: string; usado_em?: string | null; resgate_id?: string | null };
export type ResgateApp = Linha & Resgate & { item_id: string };
export type ItemLoja = Linha & { nome: string; preco: number; ativo: boolean };
