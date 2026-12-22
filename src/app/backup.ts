// "Baixar meus dados" (JSON com todas as tabelas do aparelho, páginas inclusive)
// e "Importar backup" (restaura sem duplicar: o id de cada linha é mantido).
import type { Sync } from "../dados/sync";
import type { Linha } from "../dados/tabelas";
import { TABELAS_LOCAIS, type TabelaLocal } from "../dados/local";
import { diaLocal, versoesQueFaltam, type RegistroRotina, type Rotina, type VersaoRotina } from "../jogo";

export const FORMATO = "cerne-backup";

export interface Backup {
  formato: typeof FORMATO;
  versao: 1;
  gerado_em: string;
  tabelas: Partial<Record<TabelaLocal, Linha[]>>;
}

export async function exportar(sync: Sync): Promise<Backup> {
  const tabelas: Backup["tabelas"] = {};
  for (const t of TABELAS_LOCAIS) {
    tabelas[t] = (await sync.listar(t)).map(({ user_id: _u, sincronizado_em: _s, ...resto }) => resto as Linha);
  }
  return { formato: FORMATO, versao: 1, gerado_em: new Date().toISOString(), tabelas };
}

export function nomeDoArquivo(agora = new Date()) {
  const d = agora.toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  return `cerne-backup-${d}.json`;
}

/** Lê o arquivo e confere o formato. */
export function lerBackup(texto: string): Backup {
  const b = JSON.parse(texto) as Backup;
  if (b?.formato !== FORMATO || typeof b.tabelas !== "object") throw new Error("Este arquivo não é um backup do Cerne.");
  return b;
}

/**
 * Grava cada linha pelo id (na ordem das chaves estrangeiras): a mesma linha
 * não vira duas. Linhas que já estão iguais no aparelho são puladas.
 */
export async function importar(sync: Sync, b: Backup) {
  let gravadas = 0, iguais = 0;
  for (const t of TABELAS_LOCAIS) {
    for (const linha of b.tabelas[t] ?? []) {
      if (!linha || typeof linha.id !== "string") continue;
      const { user_id: _u, sincronizado_em: _s, atualizado_em: _a, ...dados } = linha;
      const atual = await sync.obter(t, linha.id);
      if (atual && Object.entries(dados).every(([k, v]) => JSON.stringify(atual[k]) === JSON.stringify(v))) {
        iguais++;
        continue;
      }
      await sync.gravar(t, { ...dados, id: linha.id }, { manterCriado: true });
      gravadas++;
    }
  }
  // Backup de antes da Etapa 7 (sem rotinas_versoes): cada rotina ganha a versão
  // inicial, pelo mesmo critério da migração, e o placar fica igual.
  const rotinas = (await sync.listar("rotinas")) as unknown as Array<Rotina & { criado_em?: string }>;
  const versoes = (await sync.listar("rotinas_versoes")) as unknown as VersaoRotina[];
  const registros = (await sync.listar("rotinas_registro")) as unknown as RegistroRotina[];
  for (const v of versoesQueFaltam(rotinas, versoes, registros, () => crypto.randomUUID(), diaLocal(new Date()))) {
    await sync.gravar("rotinas_versoes", { ...v } as unknown as Linha);
    gravadas++;
  }
  return { gravadas, iguais };
}
