// Cache no aparelho (IndexedDB): uma "gaveta" por tabela, mais a fila de
// alterações que ainda não chegaram ao Supabase.
import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { TABELAS, SO_NO_SERVIDOR, type Linha, type Tabela } from "./tabelas";

export interface ItemFila {
  seq?: number;
  tabela: Tabela;
  id: string;
  op: "gravar" | "apagar";
  em: string;
  /** Passo intermediário: envia esta versão exata da linha, e não a atual. */
  linha?: Linha;
}

export interface Rejeitada extends ItemFila {
  motivo: string;
}

type Gavetas = { [T in Tabela]: { key: string; value: Linha } };

interface CerneDB extends DBSchema, Omit<Gavetas, SoNoServidor> {
  fila: { key: number; value: ItemFila; indexes: { porLinha: [string, string] } };
  rejeitadas: { key: number; value: Rejeitada };
  meta: { key: string; value: unknown };
}

export type BancoLocal = IDBPDatabase<CerneDB>;
type SoNoServidor = "tokens_captura" | "avisos_enviados" | "tokens_agenda";
export type TabelaLocal = Exclude<Tabela, SoNoServidor>;

export const TABELAS_LOCAIS = TABELAS.filter((t) => !SO_NO_SERVIDOR.has(t)) as TabelaLocal[];

/** Um banco por usuário: trocar de conta no mesmo aparelho não mistura dados. */
export function abrirLocal(userId: string): Promise<BancoLocal> {
  // versão 2 (Etapa 7): entra rotinas_versoes; versão 3 (Etapa 8): metas, metas_temporada
  // e dinheiro_meses; versão 4 (Janela 1): contas, notas, treinos_apex e push_inscricoes;
  // versão 5 (Novo Cerne): avaliacoes_vida; versão 6 (Biblioteca): livros e metas_leitura.
  // As gavetas que já existem ficam como estão.
  return openDB<CerneDB>(`cerne-${userId}`, 6, {
    upgrade(db, versaoAntiga) {
      for (const t of TABELAS_LOCAIS) if (!db.objectStoreNames.contains(t)) db.createObjectStore(t, { keyPath: "id" });
      if (versaoAntiga < 1) {
        const fila = db.createObjectStore("fila", { keyPath: "seq", autoIncrement: true });
        fila.createIndex("porLinha", ["tabela", "id"]);
        db.createObjectStore("rejeitadas", { keyPath: "seq", autoIncrement: true });
        db.createObjectStore("meta");
      }
    },
  });
}
