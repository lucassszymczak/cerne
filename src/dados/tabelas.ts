// Tabelas do MVP, na ordem das chaves estrangeiras (quem é referenciado vem antes).
// Essa ordem é usada para enviar a fila e para importar um backup.
export const TABELAS = [
  "temporadas",
  "marcos",
  "combos",
  "rotinas",
  "rotinas_versoes",
  "treinos_apex", // Janela 1: depende de rotinas
  "contas", // Janela 1: missoes aponta para ela
  "metas", // Etapa 8: depende de rotinas; projetos e metas_temporada dependem dela
  "metas_temporada",
  "projetos",
  "fases",
  "missoes",
  "notas", // Janela 1: aponta para missoes
  "rotinas_registro",
  "blocos_foco",
  "paginas",
  "checkins",
  "coringas",
  "loja_itens",
  "baus",
  "resgates",
  "cupons",
  "conquistas",
  "rituais",
  "plantios",
  "tokens_captura",
  "preferencias",
  "dinheiro_meses",
  "avaliacoes_vida", // Novo Cerne: nota de vida por área e mês
  "livros", // Novo Cerne, Biblioteca
  "metas_leitura",
  "push_inscricoes",
  "avisos_enviados",
  "tokens_agenda",
] as const;

export type Tabela = (typeof TABELAS)[number];

/** Tabelas que não vão para o aparelho nem para o Realtime. */
export const SO_NO_SERVIDOR: ReadonlySet<Tabela> = new Set([
  "tokens_captura",
  "avisos_enviados",
  "tokens_agenda",
]);

/** Campos comuns a toda linha. */
export interface Linha {
  id: string;
  user_id?: string;
  criado_em?: string;
  atualizado_em: string;
  [campo: string]: unknown;
}
