// Etapa 4b, parte 1: o hábito Leitura (unidade "paginas") avança o livro em leitura, num lugar só
// (marcarRotina e somarQuantidade), e desfazer devolve as páginas ao livro certo.
import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { Sync, type Remoto } from "../src/dados/sync";
import { marcarRotina, somarQuantidade } from "../src/app/acoes";
import { lerAte } from "../src/novo/biblioteca/acoes";
import { comecar, terminar } from "../src/novo/biblioteca/acoes";
import { diaVencido, ouroDaTemporada, xpDoDia, type RegistroRotina, type Registros, type Rotina } from "../src/jogo";
import { lerLeituraDoDia, moverLeitura, rotinaDeLeitura, type Livro } from "../src/jogo/livros";

const remoto: Remoto = { gravar: async () => {}, apagar: async () => {}, buscarDesde: async () => [], listarIds: async () => [] };
const USER = "00000000-0000-4000-8000-0000000000cc";
const HOJE = "2027-01-20", ONTEM = "2027-01-19";
let sync: Sync;

const leitura: Rotina = { id: "leitura", area: "conhecimento", quantidade_completa: 20, quantidade_minima: 10, unidade: "paginas", conta_para_o_dia: true, ativa: true };
const treino: Rotina = { id: "treino", area: "corpo", conta_para_o_dia: true, ativa: true };
const A = "aaaaaaaa-0000-4000-8000-000000000001", B = "aaaaaaaa-0000-4000-8000-000000000002";

async function livro(id: string, d: Partial<Livro>) {
  await sync.gravar("livros", { id, titulo: id === A ? "Walden" : "Moby Dick", autor: "", paginas: 300, pagina_atual: 0, status: "quero", modelo: "vinho", comecado_em: null, terminado_em: null, ...d });
}
const pag = async (id: string) => ((await sync.obter("livros", id)) as unknown as Livro | undefined)?.pagina_atual;
const reg = async (dia = HOJE) => (await sync.listar("rotinas_registro")).find((r) => r.rotina_id === "leitura" && r.data === dia) as (RegistroRotina & { detalhe?: unknown }) | undefined;
const livrosAgora = async () => (await sync.listar("livros")) as unknown as Livro[];

beforeEach(async () => {
  (globalThis as any).indexedDB = new IDBFactory();
  sync = await Sync.abrir(USER, remoto, { autoEnviar: false });
});

describe("regra pura moverLeitura", () => {
  const l = (id: string, d: Partial<Livro>) => ({ id, titulo: id, autor: "", paginas: 100, pagina_atual: 0, status: "quero", modelo: "vinho", ...d }) as Livro;
  it("o livro anda pela diferença e para na última página", () => {
    const r = moverLeitura(5, 20, { [A]: 5 }, [l(A, { status: "lendo", pagina_atual: 90 })]);
    expect(r.mudancas).toEqual([{ id: A, pagina_atual: 100 }]);
    expect(r.leitura).toEqual({ [A]: 15 }); // só 10 couberam
    expect(r.chegouAoFim?.id).toBe(A);
  });
  it("ao cair, devolve do último livro para o primeiro", () => {
    const r = moverLeitura(15, 8, { [A]: 10, [B]: 5 }, [l(A, { pagina_atual: 50 }), l(B, { status: "lendo", pagina_atual: 30 })]);
    expect(r.leitura).toEqual({ [A]: 8 });
    expect(r.mudancas).toEqual([{ id: B, pagina_atual: 25 }, { id: A, pagina_atual: 48 }]);
  });
  it("sem livro em leitura nada anda; detalhe estranho vira vazio; acha a rotina em páginas", () => {
    expect(moverLeitura(0, 20, {}, [l(A, {})]).mudancas).toEqual([]);
    expect(lerLeituraDoDia({ deitou: "23:00" })).toEqual({});
    expect(lerLeituraDoDia({ livros: { [A]: 3, x: "2", y: -1 } })).toEqual({ [A]: 3 });
    expect(rotinaDeLeitura([treino, leitura])?.id).toBe("leitura");
    expect(rotinaDeLeitura([{ ...leitura, ativa: false }])).toBeNull();
  });
});

describe("hábito Leitura e livro, pelas ações do app", () => {
  it("marcar completa já tendo 5 páginas soma 15 no livro, uma vez só", async () => {
    await livro(A, { status: "lendo", pagina_atual: 100 });
    await somarQuantidade(sync, leitura, HOJE, await reg(), 5);
    expect(await pag(A)).toBe(105);
    await marcarRotina(sync, leitura, HOJE, "completa");
    expect(await pag(A)).toBe(120);
    expect((await reg())?.quantidade).toBe(20);
    expect(lerLeituraDoDia((await reg())?.detalhe)).toEqual({ [A]: 20 });
    await marcarRotina(sync, leitura, HOJE, "completa"); // marcar de novo não conta duas vezes
    expect(await pag(A)).toBe(120);
  });

  it("desmarcar devolve tudo antes de apagar o registro", async () => {
    await livro(A, { status: "lendo", pagina_atual: 40 });
    await marcarRotina(sync, leitura, HOJE, "completa");
    expect(await pag(A)).toBe(60);
    await marcarRotina(sync, leitura, HOJE, null);
    expect(await pag(A)).toBe(40);
    expect(await reg()).toBeUndefined();
  });

  it("trocar de livro no meio do dia e desfazer: cada livro recebe de volta o seu", async () => {
    await livro(A, { status: "lendo", pagina_atual: 10 });
    await livro(B, { pagina_atual: 50 });
    await somarQuantidade(sync, leitura, HOJE, await reg(), 8);
    await comecar(sync, await livrosAgora(), B, HOJE); // A volta para "Quero ler" com a página
    await somarQuantidade(sync, leitura, HOJE, await reg(), 5);
    expect([await pag(A), await pag(B)]).toEqual([18, 55]);
    await somarQuantidade(sync, leitura, HOJE, await reg(), -2); // tira do último que leu
    expect([await pag(A), await pag(B)]).toEqual([18, 53]);
    await marcarRotina(sync, leitura, HOJE, null);
    expect([await pag(A), await pag(B)]).toEqual([10, 50]);
  });

  it("chegar à última página e desfazer, mesmo depois de terminar o livro", async () => {
    await livro(A, { status: "lendo", pagina_atual: 295 });
    await marcarRotina(sync, leitura, HOJE, "completa");
    expect(await pag(A)).toBe(300);
    expect(lerLeituraDoDia((await reg())?.detalhe)).toEqual({ [A]: 5 });
    expect((await reg())?.quantidade).toBe(20); // o hábito fica com as 20
    const l = (await livrosAgora()).find((x) => x.id === A)!;
    await terminar(sync, l, HOJE, false);
    await marcarRotina(sync, leitura, HOJE, null);
    expect(await pag(A)).toBe(295);
  });

  it("corrigir ontem também move o livro e devolve", async () => {
    await livro(A, { status: "lendo", pagina_atual: 0 });
    await marcarRotina(sync, leitura, ONTEM, "minima");
    expect(await pag(A)).toBe(10);
    expect(lerLeituraDoDia((await reg(ONTEM))?.detalhe)).toEqual({ [A]: 10 });
    await marcarRotina(sync, leitura, ONTEM, null);
    expect(await pag(A)).toBe(0);
  });

  it("sem livro em leitura o hábito funciona como antes; outras rotinas não mudam", async () => {
    await livro(A, { pagina_atual: 7 });
    await marcarRotina(sync, leitura, HOJE, "completa");
    expect((await reg())?.quantidade).toBe(20);
    expect((await reg())?.detalhe ?? null).toBeNull();
    expect(await pag(A)).toBe(7);
    await marcarRotina(sync, treino, HOJE, "completa");
    expect((await sync.listar("rotinas_registro")).find((r) => r.rotina_id === "treino")?.detalhe).toBeUndefined();
  });

  it("Biblioteca: 'Estou na página' conta a diferença; página menor só corrige; sem hábito, só o livro", async () => {
    await livro(A, { status: "lendo", pagina_atual: 120 });
    const l = async () => (await livrosAgora()).find((x) => x.id === A)!;
    expect(await lerAte(sync, await l(), 150, HOJE, leitura, await reg())).toEqual({ noHabito: 30, chegouAoFim: false });
    expect([await pag(A), (await reg())?.quantidade]).toEqual([150, 30]);
    expect(await lerAte(sync, await l(), 140, HOJE, leitura, await reg())).toEqual({ noHabito: 0, chegouAoFim: false });
    expect([await pag(A), (await reg())?.quantidade]).toEqual([140, 30]);
    expect(await lerAte(sync, await l(), 300, HOJE, null, undefined)).toEqual({ noHabito: 0, chegouAoFim: true });
    expect([await pag(A), (await reg())?.quantidade]).toEqual([300, 30]);
  });

  it("XP, ouro e dia vencido iguais com e sem o livro, com os mesmos registros", async () => {
    const dias = [ONTEM, HOJE];
    const contas = async () => {
      const registros = (await sync.listar("rotinas_registro")) as unknown as RegistroRotina[];
      const r: Registros = { rotinas: [leitura, treino], registros, missoes: [], projetos: [], fases: [], blocos: [], paginas: [], coringas: [] };
      const ouro = ouroDaTemporada({ temporada: { id: "t", numero: 1, inicio: "2027-01-10", fim: "2027-05-01", semanas_leves: [] } as never, registros: r, rodadasVencidas: 0, marcosLiberados: [], baus: [], resgates: [], hoje: HOJE });
      const semHora = (x: unknown) => JSON.parse(JSON.stringify(x, (k, v) => (k === "em" ? undefined : k === "eventos" ? [...v].sort((p: object, q: object) => JSON.stringify(p).localeCompare(JSON.stringify(q))) : v))); // a hora da gravação e a ordem dos eventos mudam entre as rodadas
      return { qtd: registros.map((x) => [x.rotina_id, x.data, x.versao, x.quantidade]).sort(), xp: semHora(dias.map((d) => xpDoDia(r, d))), vencido: dias.map((d) => diaVencido(r, d)), ouro };
    };
    const fazer = async () => {
      await marcarRotina(sync, treino, ONTEM, "completa");
      await marcarRotina(sync, leitura, ONTEM, "completa");
      await somarQuantidade(sync, leitura, HOJE, await reg(), 5);
      await marcarRotina(sync, treino, HOJE, "completa");
      await marcarRotina(sync, leitura, HOJE, "minima");
    };
    await fazer(); // sem livro em leitura
    const sem = await contas();
    (globalThis as any).indexedDB = new IDBFactory();
    sync = await Sync.abrir(USER, remoto, { autoEnviar: false });
    await livro(A, { status: "lendo", pagina_atual: 0 });
    await fazer(); // com livro: os registros ganham o detalhe
    const com = await contas();
    expect(lerLeituraDoDia((await reg())?.detalhe)).toEqual({ [A]: 10 });
    expect(com).toEqual(sem);
    expect(com.xp[0].xp).toBeGreaterThan(0); // as contas têm valor de verdade
  });
});
