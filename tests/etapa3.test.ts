// Gravações da Etapa 3: rotinas, bloco ligado a rotina, coringa e a lista inicial.
import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { Sync, type Remoto } from "../src/dados/sync";
import { fecharBloco, iniciarBloco, marcarRotina, somarQuantidade, usarCoringa } from "../src/app/acoes";
import { gravarListaInicial, listaInicial } from "../src/app/listaInicial";
import { versaoFeita, type RegistroRotina, type Rotina } from "../src/jogo";

const remoto: Remoto = { gravar: async () => {}, apagar: async () => {}, buscarDesde: async () => [], listarIds: async () => [] };
const USER = "00000000-0000-4000-8000-0000000000aa";
let sync: Sync;
beforeEach(async () => {
  (globalThis as any).indexedDB = new IDBFactory();
  sync = await Sync.abrir(USER, remoto, { autoEnviar: false });
});

const leitura: Rotina = { id: "leitura", area: "conhecimento", quantidade_completa: 20, quantidade_minima: 2, unidade: "paginas", conta_para_o_dia: true, ativa: true };
const conversa: Rotina = { id: "conversa", area: "marido", quantidade_completa: 30, quantidade_minima: 10, unidade: "min", conta_para_o_dia: false, ativa: true };
const treino: Rotina = { id: "treino", area: "corpo", conta_para_o_dia: true, ativa: true };
const regs = () => sync.listar("rotinas_registro") as unknown as Promise<RegistroRotina[]>;

describe("rotinas", () => {
  it("marcar e desmarcar: um registro por rotina e dia, mesmo marcando duas vezes", async () => {
    await marcarRotina(sync, treino, "2027-01-04", "completa");
    await marcarRotina(sync, treino, "2027-01-04", "minima");
    expect((await regs()).map((r) => r.versao)).toEqual(["minima"]);
    await marcarRotina(sync, treino, "2027-01-04", null);
    expect(await regs()).toHaveLength(0);
  });
  it("Leitura: +1 não conta; +1 de novo chega na mínima; +5 três vezes passa da completa", async () => {
    await somarQuantidade(sync, leitura, "2027-01-04", undefined, 1);
    let r = (await regs())[0];
    expect(versaoFeita(leitura, r)).toBeNull();
    await somarQuantidade(sync, leitura, "2027-01-04", r, 1);
    r = (await regs())[0];
    expect(versaoFeita(leitura, r)).toBe("minima");
    for (let i = 0; i < 4; i++) { await somarQuantidade(sync, leitura, "2027-01-04", r, 5); r = (await regs())[0]; }
    expect(r.quantidade).toBe(22);
    expect(versaoFeita(leitura, r)).toBe("completa");
    await somarQuantidade(sync, leitura, "2027-01-04", r, -22); // desfazer tudo
    expect(await regs()).toHaveLength(0);
  });
  it("bloco ligado a rotina em minutos soma os minutos na rotina", async () => {
    const id = await iniciarBloco(sync, { duracao: 45, area: "marido", rotina_id: "conversa" }, new Date("2027-01-04T22:00:00Z"));
    await fecharBloco(sync, id, 34, false, { rotina: conversa, dia: "2027-01-04" });
    const r = (await regs())[0];
    expect(r.quantidade).toBe(34);
    expect(versaoFeita(conversa, r)).toBe("completa");
    const b = (await sync.listar("blocos_foco"))[0];
    expect(b.minutos_validos).toBe(34);
    expect(b.concluido).toBe(false);
  });
});

describe("coringa e lista inicial", () => {
  it("o coringa do mesmo dia não duplica", async () => {
    await usarCoringa(sync, "2027-01-04");
    await usarCoringa(sync, "2027-01-04");
    expect(await sync.listar("coringas")).toHaveLength(1);
  });
  it("a lista inicial gravada duas vezes (dois aparelhos) não duplica nada", async () => {
    await gravarListaInicial(sync, listaInicial());
    await gravarListaInicial(sync, listaInicial());
    expect(await sync.listar("temporadas")).toHaveLength(1);
    expect(await sync.listar("marcos")).toHaveLength(3);
    expect(await sync.listar("combos")).toHaveLength(2);
    expect(await sync.listar("rotinas")).toHaveLength(5);
    expect(await sync.listar("loja_itens")).toHaveLength(6);
    const rot = await sync.listar("rotinas");
    expect(rot.filter((r) => r.conta_para_o_dia).map((r) => r.nome).sort()).toEqual(["Leitura", "Oração", "Treino"]);
    const t = (await sync.listar("temporadas"))[0];
    expect([t.inicio, t.fim, t.semanas_leves]).toEqual(["2027-01-03", "2027-03-27", [4, 8]]);
  });
});
