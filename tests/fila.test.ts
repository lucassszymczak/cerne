// Critério 2: sem internet, tudo é gravado no aparelho e entra na fila; ao
// reconectar, sincroniza sem duplicar. Os dois "aparelhos" falam com um servidor
// de mentira, que segue as mesmas regras do banco (vence o mais recente,
// sincronizado_em pela hora do servidor, Top 3 único).
import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { ErroPermanente, Sync, type Remoto } from "../src/dados/sync";
import type { TabelaLocal } from "../src/dados/local";
import type { Linha } from "../src/dados/tabelas";

class ServidorDeTeste {
  dados = new Map<string, Map<string, Linha>>();
  relogio = Date.parse("2027-01-04T12:00:00Z");
  chamadas = 0;

  tabela(t: string) {
    if (!this.dados.has(t)) this.dados.set(t, new Map());
    return this.dados.get(t)!;
  }

  /** Uma conexão de um aparelho, que pode ficar sem internet. */
  conexao() {
    const s = this;
    const c = {
      online: true,
      remoto: {
        async gravar(t: TabelaLocal, linhas: Linha[]) {
          c.checar();
          for (const l of linhas) {
            const tab = s.tabela(t);
            if (t === "missoes" && l.posicao_top3 != null) {
              for (const o of tab.values()) {
                if (o.id !== l.id && o.data_planejada === l.data_planejada && o.posicao_top3 === l.posicao_top3)
                  throw new ErroPermanente('duplicate key value violates unique constraint "missoes_top3_unico"');
              }
            }
            const atual = tab.get(l.id);
            if (atual && Date.parse(l.atualizado_em) < Date.parse(atual.atualizado_em)) continue; // vence o mais recente
            tab.set(l.id, { ...l, criado_em: atual?.criado_em ?? l.criado_em, sincronizado_em: new Date(++s.relogio).toISOString() });
          }
        },
        async apagar(t: TabelaLocal, ids: string[]) {
          c.checar();
          for (const id of ids) s.tabela(t).delete(id);
        },
        async buscarDesde(t: TabelaLocal, desde?: string) {
          c.checar();
          return [...s.tabela(t).values()].filter((l) => !desde || Date.parse(l.sincronizado_em as string) >= Date.parse(desde));
        },
        async listarIds(t: TabelaLocal) {
          c.checar();
          return [...s.tabela(t).keys()];
        },
      } satisfies Remoto,
      checar() {
        s.chamadas++;
        if (!c.online) throw new TypeError("Failed to fetch");
      },
    };
    return c;
  }
}

const USER = "00000000-0000-4000-8000-0000000000aa";
let relogioAparelho: number;
const agora = () => new Date(relogioAparelho);

async function aparelho(servidor: ServidorDeTeste) {
  // cada aparelho tem o próprio IndexedDB
  (globalThis as any).indexedDB = new IDBFactory();
  const conexao = servidor.conexao();
  const sync = await Sync.abrir(USER, conexao.remoto, { agora, autoEnviar: false });
  return { sync, conexao };
}

let servidor: ServidorDeTeste;
beforeEach(() => {
  servidor = new ServidorDeTeste();
  relogioAparelho = Date.parse("2027-01-04T09:00:00Z");
});

describe("fila de alterações", () => {
  it("sem internet, grava no aparelho e guarda na fila", async () => {
    const { sync, conexao } = await aparelho(servidor);
    conexao.online = false;
    await sync.gravar("missoes", { id: "m1", titulo: "Ligar para o banco", status: "entrada" });
    await sync.gravar("rotinas_registro", { id: "r1", rotina_id: "leitura", data: "2027-01-04", versao: "minima", quantidade: 2 });
    await sync.gravar("blocos_foco", { id: "f1", duracao: 45, area: "trabalho" });
    await sync.gravar("paginas", { id: "p1", data: "2027-01-04", texto: "Hoje", palavras: 1 });
    await sync.sincronizar();

    expect((await sync.listar("missoes")).map((m) => m.titulo)).toEqual(["Ligar para o banco"]);
    expect(sync.estado.pendentes).toBe(4);
    expect(sync.estado.online).toBe(false);
    expect(servidor.tabela("missoes").size).toBe(0);
  });

  it("ao reconectar, envia tudo uma vez só, sem duplicar", async () => {
    const { sync, conexao } = await aparelho(servidor);
    conexao.online = false;
    await sync.gravar("missoes", { id: "m1", titulo: "Rascunho", status: "entrada" });
    relogioAparelho += 1000;
    await sync.gravar("missoes", { id: "m1", titulo: "Ligar para o banco" }); // editou de novo, offline
    relogioAparelho += 1000;
    await sync.gravar("missoes", { id: "m1", status: "feita" }); // e concluiu
    for (let q = 1; q <= 5; q++) {
      relogioAparelho += 1000;
      await sync.gravar("rotinas_registro", { id: "r1", rotina_id: "leitura", data: "2027-01-04", versao: "minima", quantidade: q });
    }
    expect(sync.estado.pendentes).toBe(2); // uma entrada por linha

    conexao.online = true;
    await Promise.all([sync.sincronizar(), sync.sincronizar()]); // duas chamadas juntas não enviam em dobro
    await sync.sincronizar();

    expect(sync.estado.pendentes).toBe(0);
    expect(sync.estado.online).toBe(true);
    expect(servidor.tabela("missoes").size).toBe(1);
    expect(servidor.tabela("missoes").get("m1")).toMatchObject({ titulo: "Ligar para o banco", status: "feita" });
    expect(servidor.tabela("rotinas_registro").get("r1")?.quantidade).toBe(5);
    expect(await sync.listar("missoes")).toHaveLength(1);
  });

  it("a fila sobrevive a fechar e abrir o app", async () => {
    const { sync, conexao } = await aparelho(servidor);
    conexao.online = false;
    await sync.gravar("paginas", { id: "p1", data: "2027-01-04", texto: "Sem internet", palavras: 2 });
    sync.fechar();

    const conexao2 = servidor.conexao();
    const reaberto = await Sync.abrir(USER, conexao2.remoto, { agora, autoEnviar: false });
    expect(reaberto.estado.pendentes).toBe(1);
    expect((await reaberto.obter("paginas", "p1"))?.texto).toBe("Sem internet");
    await reaberto.sincronizar();
    expect(servidor.tabela("paginas").get("p1")?.texto).toBe("Sem internet");
    expect(reaberto.estado.pendentes).toBe(0);
  });

  it("apagar offline também sincroniza", async () => {
    const { sync, conexao } = await aparelho(servidor);
    await sync.gravar("missoes", { id: "m1", titulo: "x" });
    await sync.sincronizar();
    conexao.online = false;
    await sync.apagar("missoes", "m1");
    conexao.online = true;
    await sync.sincronizar();
    expect(servidor.tabela("missoes").has("m1")).toBe(false);
  });

  it("uma regra do banco recusa uma alteração sem travar a fila", async () => {
    const { sync } = await aparelho(servidor);
    await sync.gravar("missoes", { id: "a", titulo: "A", data_planejada: "2027-01-04", posicao_top3: 1 });
    await sync.sincronizar();
    // simula a mesma posição criada no outro aparelho
    servidor.tabela("missoes").set("b", {
      id: "b", titulo: "B", data_planejada: "2027-01-05", posicao_top3: 1, atualizado_em: agora().toISOString(), sincronizado_em: "x",
    });
    await sync.gravar("missoes", { id: "c", titulo: "C", data_planejada: "2027-01-05", posicao_top3: 1 });
    await sync.gravar("missoes", { id: "d", titulo: "D" });
    await sync.sincronizar();
    expect(sync.estado.pendentes).toBe(0);
    expect(sync.estado.rejeitadas).toBe(1);
    expect((await sync.rejeitadas())[0].motivo).toMatch(/top3/);
    expect(servidor.tabela("missoes").has("d")).toBe(true);
  });
});

describe("dois aparelhos", () => {
  it("o que foi feito offline num aparelho chega ao outro, mesmo com hora antiga", async () => {
    const celular = await aparelho(servidor);
    const computador = await aparelho(servidor);

    // computador já sincronizou antes
    await computador.sync.gravar("missoes", { id: "m0", titulo: "Antiga" });
    await computador.sync.sincronizar();

    // celular fica offline de manhã e escreve
    celular.conexao.online = false;
    await celular.sync.gravar("paginas", { id: "p1", data: "2027-01-04", texto: "Escrito às 9h, offline" });

    // horas depois, o computador sincroniza de novo (seu marcador avança)
    relogioAparelho += 5 * 3600_000;
    await computador.sync.gravar("missoes", { id: "m2", titulo: "Tarde" });
    await computador.sync.sincronizar();

    // o celular volta à internet e envia a página com a hora das 9h
    celular.conexao.online = true;
    await celular.sync.sincronizar();

    // o computador recebe mesmo assim, porque o marcador é a hora do servidor
    await computador.sync.sincronizar();
    expect((await computador.sync.obter("paginas", "p1"))?.texto).toBe("Escrito às 9h, offline");
    expect((await celular.sync.listar("missoes")).map((m) => m.id).sort()).toEqual(["m0", "m2"]);
  });

  it("em conflito vence a alteração mais recente, nos dois aparelhos", async () => {
    const celular = await aparelho(servidor);
    const computador = await aparelho(servidor);
    await celular.sync.gravar("missoes", { id: "m1", titulo: "Original" });
    await celular.sync.sincronizar();
    await computador.sync.sincronizar();

    celular.conexao.online = false;
    relogioAparelho += 1000;
    await celular.sync.gravar("missoes", { id: "m1", titulo: "Do celular (mais antiga)" });
    relogioAparelho += 1000;
    await computador.sync.gravar("missoes", { id: "m1", titulo: "Do computador (mais nova)" });
    await computador.sync.sincronizar();

    celular.conexao.online = true;
    await celular.sync.sincronizar();
    await computador.sync.sincronizar();

    expect(servidor.tabela("missoes").get("m1")?.titulo).toBe("Do computador (mais nova)");
    expect((await celular.sync.obter("missoes", "m1"))?.titulo).toBe("Do computador (mais nova)");
    expect((await computador.sync.obter("missoes", "m1"))?.titulo).toBe("Do computador (mais nova)");
  });

  it("o que foi apagado num aparelho some do outro na conferência", async () => {
    const celular = await aparelho(servidor);
    const computador = await aparelho(servidor);
    await celular.sync.gravar("missoes", { id: "m1", titulo: "x" });
    await celular.sync.sincronizar();
    await computador.sync.sincronizar();
    expect(await computador.sync.obter("missoes", "m1")).toBeDefined();

    await celular.sync.apagar("missoes", "m1");
    await celular.sync.sincronizar();
    await computador.sync.sincronizar({ conferirApagados: true });
    expect(await computador.sync.obter("missoes", "m1")).toBeUndefined();
  });

  it("mudança pelo Realtime aplica a mais recente e ignora a mais antiga", async () => {
    const { sync } = await aparelho(servidor);
    await sync.gravar("missoes", { id: "m1", titulo: "Local" });
    await sync.aplicarRemota("missoes", { id: "m1", titulo: "Velha", atualizado_em: "2020-01-01T00:00:00Z" });
    expect((await sync.obter("missoes", "m1"))?.titulo).toBe("Local");
    await sync.aplicarRemota("missoes", { id: "m1", titulo: "Nova", atualizado_em: "2030-01-01T00:00:00Z" });
    expect((await sync.obter("missoes", "m1"))?.titulo).toBe("Nova");
  });
});

describe("Top 3: trocar posições", () => {
  it("trocar a 1 com a 2, mesmo offline, chega ao servidor sem ser recusado", async () => {
    const { moverNoTop3 } = await import("../src/app/acoes");
    const { sync, conexao } = await aparelho(servidor);
    const dia = "2027-01-04";
    await sync.gravar("missoes", { id: "a", titulo: "A", status: "aberta", data_planejada: dia, posicao_top3: 1 });
    await sync.gravar("missoes", { id: "b", titulo: "B", status: "aberta", data_planejada: dia, posicao_top3: 2 });
    await sync.sincronizar();

    conexao.online = false;
    relogioAparelho += 1000;
    await moverNoTop3(sync, (await sync.listar("missoes")) as any, "a", dia, 2);
    const local = Object.fromEntries((await sync.listar("missoes")).map((m) => [m.id, m.posicao_top3]));
    expect(local).toEqual({ a: 2, b: 1 });

    conexao.online = true;
    await sync.sincronizar();
    expect(sync.estado.rejeitadas).toBe(0);
    expect(servidor.tabela("missoes").get("a")?.posicao_top3).toBe(2);
    expect(servidor.tabela("missoes").get("b")?.posicao_top3).toBe(1);
  });

  it("pôr no lugar de outra tira a outra do Top 3", async () => {
    const { moverNoTop3 } = await import("../src/app/acoes");
    const { sync } = await aparelho(servidor);
    const dia = "2027-01-04";
    await sync.gravar("missoes", { id: "a", titulo: "A", status: "aberta", data_planejada: dia, posicao_top3: 1 });
    await sync.gravar("missoes", { id: "c", titulo: "C", status: "entrada" });
    await sync.sincronizar();
    await moverNoTop3(sync, (await sync.listar("missoes")) as any, "c", dia, 1);
    await sync.sincronizar();
    expect(sync.estado.rejeitadas).toBe(0);
    expect(servidor.tabela("missoes").get("c")).toMatchObject({ posicao_top3: 1, status: "aberta" });
    expect(servidor.tabela("missoes").get("a")?.posicao_top3).toBeNull();
  });
});
