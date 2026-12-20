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

interface CerneDB extends DBSchema, Omit<Gavetas, "tokens_captura"> {
  fila: { key: number; value: ItemFila; indexes: { porLinha: [string, string] } };
  rejeitadas: { key: number; value: Rejeitada };
  meta: { key: string; value: unknown };
}

export type BancoLocal = IDBPDatabase<CerneDB>;
export type TabelaLocal = Exclude<Tabela, "tokens_captura">;

export const TABELAS_LOCAIS = TABELAS.filter((t) => !SO_NO_SERVIDOR.has(t)) as TabelaLocal[];

/** Um banco por usuário: trocar de conta no mesmo aparelho não mistura dados. */
export function abrirLocal(userId: string): Promise<BancoLocal> {
  return openDB<CerneDB>(`cerne-${userId}`, 1, {
    upgrade(db) {
      for (const t of TABELAS_LOCAIS) db.createObjectStore(t, { keyPath: "id" });
      const fila = db.createObjectStore("fila", { keyPath: "seq", autoIncrement: true });
      fila.createIndex("porLinha", ["tabela", "id"]);
      db.createObjectStore("rejeitadas", { keyPath: "seq", autoIncrement: true });
      db.createObjectStore("meta");
    },
  });
}
