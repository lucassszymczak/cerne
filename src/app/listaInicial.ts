// A lista do Lucas (CLAUDE.md, 18/12), pré-preenchida no primeiro acesso.
import type { Sync } from "../dados/sync";
import { diaLocal, versaoDeHoje, type Area, type Rotina } from "../jogo";
import type { Linha } from "../dados/tabelas";
import { idDe } from "./ids";
import { T1_PADRAO } from "./padroes";

export interface RotinaInicial {
  chave: string;
  nome: string;
  area: Area;
  versao_completa: string;
  versao_minima: string;
  quantidade_completa: number | null;
  quantidade_minima: number | null;
  unidade: "paginas" | "min" | null;
  conta_para_o_dia: boolean;
  combo: "manha" | "noite";
  ordem_no_combo: number;
}

export interface ListaInicial {
  rotinas: RotinaInicial[];
  loja: Array<{ chave: string; nome: string; preco: number }>;
  marcos: Array<{ semana: 4 | 8 | 12; rodadas_necessarias: number; recompensa: string; recompensa_minima: string | null }>;
}

export const listaInicial = (): ListaInicial => ({
  rotinas: [
    { chave: "treino", nome: "Treino", area: "corpo", versao_completa: "O treino", versao_minima: "15 min de caminhada ou alongamento",
      quantidade_completa: null, quantidade_minima: null, unidade: null, conta_para_o_dia: true, combo: "manha", ordem_no_combo: 1 },
    { chave: "oracao", nome: "Oração", area: "fe", versao_completa: "A oração", versao_minima: "5 minutos de oração ou silêncio",
      quantidade_completa: null, quantidade_minima: null, unidade: null, conta_para_o_dia: true, combo: "manha", ordem_no_combo: 2 },
    { chave: "leitura", nome: "Leitura", area: "conhecimento", versao_completa: "20 páginas", versao_minima: "2 páginas",
      quantidade_completa: 20, quantidade_minima: 2, unidade: "paginas", conta_para_o_dia: true, combo: "manha", ordem_no_combo: 3 },
    { chave: "conversa", nome: "Conversa sem tela", area: "marido", versao_completa: "30 min", versao_minima: "10 min",
      quantidade_completa: 30, quantidade_minima: 10, unidade: "min", conta_para_o_dia: false, combo: "noite", ordem_no_combo: 1 },
    { chave: "brincar", nome: "Brincar com os filhos", area: "pai", versao_completa: "30 min", versao_minima: "10 min",
      quantidade_completa: 30, quantidade_minima: 10, unidade: "min", conta_para_o_dia: false, combo: "noite", ordem_no_combo: 2 },
  ],
  loja: [
    { chave: "cafe", nome: "Café especial", preco: 50 },
    { chave: "videogame", nome: "1 hora de videogame", preco: 80 },
    { chave: "livro", nome: "Livro novo", preco: 200 },
    { chave: "acessorio", nome: "Acessório de treino", preco: 300 },
    { chave: "tarde", nome: "Tarde livre", preco: 400 },
    { chave: "jogo", nome: "Jogo novo", preco: 500 },
  ],
  marcos: [
    { semana: 4, rodadas_necessarias: 3, recompensa: "+100 ouro e uma conquista", recompensa_minima: null },
    { semana: 8, rodadas_necessarias: 6, recompensa: "+150 ouro e uma conquista", recompensa_minima: null },
    { semana: 12, rodadas_necessarias: 9, recompensa: "Viagem em família com a prova de corrida e mais dias",
      recompensa_minima: "Um fim de semana perto de casa" },
  ],
});

/** Grava a T1 e a lista conferida. Ids fixos: repetir não duplica nada. */
export async function gravarListaInicial(sync: Sync, l: ListaInicial) {
  const u = sync.userId;
  const t1 = idDe(u, "temporada", "1");
  await sync.gravar("temporadas", { id: t1, numero: 1, inicio: T1_PADRAO.inicio, fim: T1_PADRAO.fim, semanas_leves: T1_PADRAO.semanas_leves, pre_temporada_inicio: "2026-12-20" });
  for (const m of l.marcos) await sync.gravar("marcos", { id: idDe(u, "marco", "1", String(m.semana)), temporada_id: t1, ...m });
  const combos = { manha: idDe(u, "combo", "manha"), noite: idDe(u, "combo", "noite") };
  await sync.gravar("combos", { id: combos.manha, nome: "Manhã", periodo: "manha" });
  await sync.gravar("combos", { id: combos.noite, nome: "Noite", periodo: "noite" });
  for (const { chave, combo, ...r } of l.rotinas) {
    const rotina = { id: idDe(u, "rotina", chave), ...r, nome: r.nome.trim(), combo_id: combos[combo], ativa: true };
    await sync.gravar("rotinas", rotina);
    // a rotina nasce com a primeira versão (Etapa 7)
    await sync.gravar("rotinas_versoes", { ...versaoDeHoje(rotina as Rotina, [], diaLocal(new Date()), () => idDe(u, "rotina-versao", chave)) } as unknown as Linha);
  }
  for (const { chave, ...i } of l.loja) await sync.gravar("loja_itens", { id: idDe(u, "loja", chave), nome: i.nome.trim(), preco: i.preco, ativo: true });
  await sync.gravar("preferencias", { id: u });
}
