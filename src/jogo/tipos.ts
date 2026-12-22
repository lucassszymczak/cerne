// Os registros que o motor lê. São as colunas das tabelas do Supabase que
// importam para as regras (as outras são ignoradas).

/** Um dia do calendário, "aaaa-mm-dd", no fuso de São Paulo. */
export type Dia = string;

export const AREAS = ["trabalho", "conhecimento", "financas", "corpo", "marido", "pai", "fe", "lazer"] as const;
export type Area = (typeof AREAS)[number];

export interface Temporada {
  numero: number;
  inicio: Dia; // um domingo
  fim: Dia; // um sábado
  semanas_leves: number[];
}

export interface Rotina {
  id: string;
  area: Area;
  quantidade_completa?: number | null;
  quantidade_minima?: number | null;
  unidade?: string | null;
  conta_para_o_dia: boolean;
  combo_id?: string | null;
  ordem_no_combo?: number | null;
  ativa: boolean;
}

export interface RegistroRotina {
  rotina_id: string;
  data: Dia;
  versao: "completa" | "minima";
  quantidade?: number | null;
  atualizado_em: string;
}

export interface Missao {
  id: string;
  area?: Area | null;
  status: "entrada" | "aberta" | "feita" | "arquivada";
  data_planejada?: Dia | null;
  posicao_top3?: number | null;
  projeto_id?: string | null;
  feita_em?: string | null;
  titulo?: string;
}

export interface Projeto {
  id: string;
  area?: Area | null;
  status: "ativo" | "fila" | "concluido" | "arquivado";
  concluido_em?: string | null;
  nome?: string;
}

export interface Fase {
  projeto_id: string;
  concluida_em?: string | null;
}

export interface BlocoFoco {
  area: Area;
  inicio: string;
  termino_previsto: string;
  concluido: boolean;
  minutos_validos?: number | null;
  atualizado_em: string;
}

export interface Pagina {
  data: Dia;
  palavras: number;
  area_xp?: Area | null;
  atualizado_em: string;
}

export interface Coringa {
  data_coberta: Dia;
}

export interface Marco {
  semana: number;
  rodadas_necessarias: number;
  liberado_em?: string | null;
}

export type Premio = "ouro20" | "ouro40" | "cupom";

export interface Bau {
  rodada: Dia;
  premio: Premio;
  aberto_em?: string | null;
}

export interface Resgate {
  id: string;
  preco_pago: number;
  cupom_id?: string | null;
  resgatado_em: string;
  desfeito_em?: string | null;
}

export interface Cupom {
  id: string;
  valido_ate: Dia;
  usado_em?: string | null;
  resgate_id?: string | null;
}

export interface Plantio {
  rodada: Dia;
  especie: string;
}

/** Tudo o que o motor precisa. Cada lista pode vir vazia. */
export interface Registros {
  rotinas: Rotina[];
  /**
   * Versões das rotinas (Etapa 7): cada dia conta pela regra daquele dia. Sem a
   * lista, vale o estado atual das rotinas.
   */
  versoes?: import("./versoes").VersaoRotina[];
  registros: RegistroRotina[];
  missoes: Missao[];
  projetos: Projeto[];
  fases: Fase[];
  blocos: BlocoFoco[];
  paginas: Pagina[];
  coringas: Coringa[];
}
