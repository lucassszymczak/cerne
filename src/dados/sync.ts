// Offline primeiro: toda gravação vai ao aparelho e à fila; a fila é enviada ao
// Supabase quando há internet. Em conflito vence o atualizado_em mais recente
// (no aparelho, aqui; no banco, pelo gatilho vence_mais_recente).
import { lembrarEm } from "../jogo/avisos";
import { abrirLocal, TABELAS_LOCAIS, type BancoLocal, type ItemFila, type TabelaLocal } from "./local";
import type { Linha } from "./tabelas";

/** O que a sincronização precisa do servidor. A versão real está em remoto-supabase.ts. */
export interface Remoto {
  gravar(tabela: TabelaLocal, linhas: Linha[]): Promise<void>;
  apagar(tabela: TabelaLocal, ids: string[]): Promise<void>;
  /** Linhas recebidas pelo servidor (sincronizado_em) a partir de `desde` (todas, se não houver). */
  buscarDesde(tabela: TabelaLocal, desde?: string): Promise<Linha[]>;
  /** Todos os ids da tabela, para perceber o que foi apagado no outro aparelho. */
  listarIds(tabela: TabelaLocal): Promise<string[]>;
}

/** Erro do servidor que não melhora tentando de novo (regra do banco, permissão). */
export class ErroPermanente extends Error {}

export interface EstadoSync {
  online: boolean;
  pendentes: number;
  rejeitadas: number;
  enviando: boolean;
  ultimaSync?: string;
  erro?: string;
}

type Ouvinte = () => void;

/** Busca de novo o último minuto, para não perder gravações que terminaram juntas. */
const MARGEM_MS = 60_000;

const maisRecente = (a?: string, b?: string) => (Date.parse(a ?? "") || 0) > (Date.parse(b ?? "") || 0);

/**
 * Janela 1: a hora exata do aviso acompanha a missão ou o bilhete. É recalculada a cada
 * gravação (dia, hora ou antecedência mudaram) e some quando a hora some. Bilhete que
 * virou tarefa não avisa: quem avisa é a missão.
 */
export function comLembrete(tabela: TabelaLocal, linha: Linha) {
  if (tabela === "missoes") {
    linha.lembrar_em = lembrarEm(linha.data_planejada as string | null, linha.hora as string | null, linha.antecedencia_min as number | null);
  } else if (tabela === "notas") {
    linha.lembrar_em = linha.missao_id ? null : lembrarEm(linha.data as string | null, linha.hora as string | null, linha.antecedencia_min as number | null);
  }
  return linha;
}

export class Sync {
  private ouvintes = new Set<Ouvinte>();
  private emAndamento: Promise<void> | null = null;
  estado: EstadoSync = { online: true, pendentes: 0, rejeitadas: 0, enviando: false };

  private constructor(
    readonly db: BancoLocal,
    readonly userId: string,
    private remoto: Remoto,
    private agora: () => Date = () => new Date(),
    private autoEnviar = true,
  ) {}

  static async abrir(userId: string, remoto: Remoto, opcoes: { agora?: () => Date; autoEnviar?: boolean } = {}) {
    const s = new Sync(await abrirLocal(userId), userId, remoto, opcoes.agora, opcoes.autoEnviar ?? true);
    s.estado.ultimaSync = (await s.db.get("meta", "ultimaSync")) as string | undefined;
    await s.contar();
    return s;
  }

  // ---- leitura ------------------------------------------------------------

  listar<T extends Linha = Linha>(tabela: TabelaLocal): Promise<T[]> {
    return this.db.getAll(tabela) as Promise<T[]>;
  }

  obter<T extends Linha = Linha>(tabela: TabelaLocal, id: string): Promise<T | undefined> {
    return this.db.get(tabela, id) as Promise<T | undefined>;
  }

  // ---- escrita (sempre no aparelho primeiro) ------------------------------

  /**
   * Grava no aparelho e põe na fila. Com `passoIntermediario`, esta versão é
   * enviada como está, antes das alterações seguintes da mesma linha (usado para
   * trocar posições do Top 3 sem esbarrar na regra de posição única do banco).
   */
  async gravar<T extends Partial<Linha> & { id: string }>(
    tabela: TabelaLocal,
    dados: T,
    opcoes: { passoIntermediario?: boolean; manterCriado?: boolean } = {},
  ): Promise<Linha> {
    const em = this.agora().toISOString();
    const tx = this.db.transaction([tabela, "fila"], "readwrite");
    const atual = await tx.objectStore(tabela).get(dados.id);
    const linha: Linha = {
      ...atual,
      ...dados,
      user_id: this.userId,
      criado_em: (opcoes.manterCriado && typeof dados.criado_em === "string" ? dados.criado_em : undefined) ?? atual?.criado_em ?? em,
      atualizado_em: em,
    };
    comLembrete(tabela, linha);
    await tx.objectStore(tabela).put(linha);
    const item: ItemFila = { tabela, id: linha.id, op: "gravar", em };
    if (opcoes.passoIntermediario) await tx.objectStore("fila").add({ ...item, linha });
    else await this.enfileirar(tx.objectStore("fila"), item);
    await tx.done;
    await this.mudou();
    return linha;
  }

  async apagar(tabela: TabelaLocal, id: string) {
    const em = this.agora().toISOString();
    const tx = this.db.transaction([tabela, "fila"], "readwrite");
    await tx.objectStore(tabela).delete(id);
    await this.enfileirar(tx.objectStore("fila"), { tabela, id, op: "apagar", em });
    await tx.done;
    await this.mudou();
  }

  /**
   * Uma linha tem no máximo um item comum na fila: o envio sempre lê a versão
   * atual. Passos intermediários ficam onde estão.
   */
  private async enfileirar(fila: any, item: ItemFila) {
    const antigos: ItemFila[] = await fila.index("porLinha").getAll([item.tabela, item.id]);
    for (const a of antigos) if (!a.linha) await fila.delete(a.seq);
    await fila.add(item);
  }

  // ---- envio e recebimento ------------------------------------------------

  /** Envia a fila e depois busca o que mudou no servidor. Chamadas simultâneas se juntam. */
  sincronizar(opcoes: { conferirApagados?: boolean } = {}): Promise<void> {
    if (!this.emAndamento) {
      this.emAndamento = (async () => {
        this.estado.enviando = true;
        this.avisar();
        try {
          await this.enviarFila();
          await this.receber(opcoes.conferirApagados ?? false);
          const em = this.agora().toISOString();
          await this.db.put("meta", em, "ultimaSync");
          this.estado = { ...this.estado, online: true, ultimaSync: em, erro: undefined };
        } catch (e) {
          this.estado = { ...this.estado, online: false, erro: String((e as Error)?.message ?? e) };
        } finally {
          this.estado.enviando = false;
          this.emAndamento = null;
          await this.contar();
        }
      })();
    }
    return this.emAndamento;
  }

  /** Envia na ordem em que as alterações foram feitas. Sem internet, para e guarda o resto. */
  async enviarFila() {
    const itens = await this.db.getAll("fila");
    for (const item of itens) {
      try {
        if (item.op === "gravar") {
          const linha = item.linha ?? (await this.db.get(item.tabela as TabelaLocal, item.id));
          if (linha) await this.remoto.gravar(item.tabela as TabelaLocal, [linha]);
        } else {
          await this.remoto.apagar(item.tabela as TabelaLocal, [item.id]);
        }
      } catch (e) {
        if (!(e instanceof ErroPermanente)) throw e; // sem internet: tenta depois
        // Regra do banco recusou (ex.: 4º projeto ativo). Guarda o motivo e segue.
        const { seq: _seq, ...resto } = item;
        await this.db.add("rejeitadas", { ...resto, motivo: e.message });
      }
      // Só tira da fila se ninguém alterou a linha enquanto ela era enviada.
      const tx = this.db.transaction("fila", "readwrite");
      const atual = await tx.store.get(item.seq!);
      if (atual && atual.em === item.em) await tx.store.delete(item.seq!);
      await tx.done;
    }
  }

  private async receber(conferirApagados: boolean) {
    for (const tabela of TABELAS_LOCAIS) {
      // O marcador é o sincronizado_em, a hora em que o SERVIDOR recebeu a linha.
      // Assim, uma alteração feita offline horas antes também chega ao outro aparelho.
      const chave = `desde:${tabela}`;
      const desde = (await this.db.get("meta", chave)) as string | undefined;
      const margem = desde ? new Date(Date.parse(desde) - MARGEM_MS).toISOString() : undefined;
      const linhas = await this.remoto.buscarDesde(tabela, margem);
      let maior = desde;
      for (const l of linhas) {
        await this.aplicarRemota(tabela, l, false);
        const s = l.sincronizado_em as string | undefined;
        if (s && (!maior || maisRecente(s, maior))) maior = s;
      }
      if (maior) await this.db.put("meta", maior, chave);
      if (conferirApagados) {
        const noServidor = new Set(await this.remoto.listarIds(tabela));
        const pendentes = await this.idsPendentes(tabela);
        for (const id of await this.db.getAllKeys(tabela)) {
          if (!noServidor.has(id) && !pendentes.has(id)) await this.db.delete(tabela, id);
        }
      }
    }
    await this.mudou(false);
  }

  /** Aplica uma linha vinda do servidor (busca ou Realtime): vence a mais recente. */
  async aplicarRemota(tabela: TabelaLocal, linha: Linha, avisar = true) {
    const local = await this.db.get(tabela, linha.id);
    if (local && maisRecente(local.atualizado_em, linha.atualizado_em)) return; // a daqui é mais nova
    await this.db.put(tabela, linha);
    if (avisar) await this.mudou(false);
  }

  /** Um apagamento que chegou pelo Realtime. */
  async aplicarApagamento(tabela: TabelaLocal, id: string) {
    if ((await this.idsPendentes(tabela)).has(id)) return;
    await this.db.delete(tabela, id);
    await this.mudou(false);
  }

  private async idsPendentes(tabela: TabelaLocal) {
    const itens = await this.db.getAll("fila");
    return new Set(itens.filter((i) => i.tabela === tabela).map((i) => i.id));
  }

  rejeitadas() {
    return this.db.getAll("rejeitadas");
  }

  // ---- avisos para a interface -------------------------------------------

  assinar(fn: Ouvinte) {
    this.ouvintes.add(fn);
    return () => void this.ouvintes.delete(fn);
  }

  private async contar() {
    this.estado = {
      ...this.estado,
      pendentes: await this.db.count("fila"),
      rejeitadas: await this.db.count("rejeitadas"),
    };
    this.avisar();
  }

  private async mudou(local = true) {
    await this.contar();
    if (local && this.autoEnviar) void this.sincronizar(); // tenta enviar logo; sem internet, fica na fila
  }

  private avisar() {
    for (const fn of this.ouvintes) fn();
  }

  fechar() {
    this.db.close();
  }
}
