// Etapa 5: floresta, baú, loja, backup e captura.
import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { Sync, type Remoto } from "../src/dados/sync";
import { idDe } from "../src/app/ids";
import { abrirBau, desfazerResgate, plantar, registrarConquista, resgatar } from "../src/app/acoes";
import { exportar, importar, lerBackup } from "../src/app/backup";
import { novoToken, sha256 } from "../src/app/captura";
import {
  POSICOES, arvoresDaTemporada, cenariosDaEstacao, efeitoDaVariacao, enquadrar, porNaCena, luzDoTema, temaDaLuz, HORIZONTE,
} from "../src/floresta/cena";
import { imagensDaArvore, ESPECIES } from "../src/floresta/especies";
import {
  cupomDisponivel, estacaoDaRodada, ouroDaTemporada, precoComCupom, sorteioDoBau,
  type ResultadoRodada, type Registros, type Temporada,
} from "../src/jogo";

const remoto: Remoto = { gravar: () => new Promise(() => {}), apagar: () => new Promise(() => {}), buscarDesde: async () => [], listarIds: async () => [] };
const USER = "00000000-0000-4000-8000-0000000000cc";
let sync: Sync;
beforeEach(async () => {
  (globalThis as any).indexedDB = new IDBFactory();
  sync = await Sync.abrir(USER, remoto, { autoEnviar: false });
});

const T1: Temporada = { numero: 1, inicio: "2027-01-03", fim: "2027-03-27", semanas_leves: [4, 8] };
const res = (rodada: number, diasVencidos: number, status: ResultadoRodada["status"], leve = false): ResultadoRodada => {
  const d = new Date(Date.UTC(2027, 0, 3 + (rodada - 1) * 7)).toISOString().slice(0, 10);
  return { rodada, domingo: d, sabado: d, leve, meta: leve ? 3 : 5, diasVencidos, dias: [], status, faltam: 0 };
};

describe("floresta", () => {
  it("uma árvore por rodada já começada, na fase certa, repetindo a última espécie", () => {
    const resultados = [res(1, 6, "vencida"), res(2, 3, "perdida"), res(3, 2, "em_andamento"), res(4, 0, "futura", true)];
    const plantios = [{ rodada: "2027-01-03", especie: "araucaria", variacao: 7 }];
    const a = arvoresDaTemporada(resultados, plantios, 3);
    expect(a.map((x) => [x.rodada, x.fase, x.especie, x.atual])).toEqual([
      [1, "arvore", "araucaria", false],
      [2, "muda", "araucaria", false], // rodada perdida fica como muda
      [3, "broto", "araucaria", true],
    ]);
    expect(a[0].variacao).toBe(7);
    // sem plantio gravado, a variação é estável
    expect(a[1].variacao).toBe(arvoresDaTemporada(resultados, plantios, 3)[1].variacao);
  });

  it("na pré-temporada não se planta", () => {
    expect(arvoresDaTemporada([res(1, 0, "futura")], [{ rodada: "2027-01-03", especie: "araucaria" }], null)).toEqual([]);
  });

  it("araucária adulta usa as pinhas nas rodadas 4 a 9 e a base nas outras", () => {
    for (let r = 1; r <= 12; r++) {
      const [primeira] = imagensDaArvore("araucaria", "arvore", estacaoDaRodada(r));
      expect(primeira.endsWith(r >= 4 && r <= 9 ? "arvore-pinhas-cena.webp" : "arvore-cena.webp")).toBe(true);
    }
    // muda, broto e semente não mudam com a estação
    expect(imagensDaArvore("araucaria", "muda", "inverno")).toEqual(["/floresta/araucaria/muda-cena.webp"]);
  });

  it("espécie sem arte usa o substituto e não pode ser escolhida", () => {
    expect(ESPECIES.filter((e) => e.arte).map((e) => e.slug)).toEqual(["araucaria"]);
    expect(imagensDaArvore("ipe-amarelo", "arvore", "inverno")).toEqual(["/floresta/araucaria/arvore-cena.webp"]);
  });

  it("sem o cenário de uma estação, a cena continua na anterior", () => {
    expect(cenariosDaEstacao("inverno", "noite")).toEqual([
      "/floresta/inverno/cena-noite.webp", "/floresta/outono/cena-noite.webp", "/floresta/verao/cena-noite.webp",
    ]);
  });

  it("tema e luz andam juntos", () => {
    expect(luzDoTema("brasa")).toBe("por");
    expect(luzDoTema("grafite")).toBe("chuva");
    expect(temaDaLuz("neblina")).toBe("petroleo");
    expect(luzDoTema("desconhecido")).toBe("por");
  });

  it("altura = 1,15 × (base − horizonte) × fase × espécie × variação, desenhadas de trás para a frente", () => {
    const en = enquadrar(390, 844);
    expect(en.horizonte).toBeCloseTo(HORIZONTE * 844, 0);
    const arvores = [3, 7].map((rodada) => ({ rodada, domingo: "", especie: "araucaria", fase: "arvore" as const, variacao: 0, atual: false }));
    const postas = porNaCena(arvores, 390, en);
    expect(postas[0].rodada).toBe(7); // a do fundo primeiro
    const frente = postas[1];
    const ajuste = efeitoDaVariacao(0).ajuste;
    expect(frente.altura).toBeCloseTo(1.15 * (frente.base - en.horizonte) * ajuste, 5);
    expect(frente.base).toBeCloseTo(POSICOES[2].y * 844, 0);
  });

  it("a variação espelha e muda o tamanho em até 8%", () => {
    for (let v = 0; v < 1000; v += 37) {
      const e = efeitoDaVariacao(v);
      expect(e.ajuste).toBeGreaterThanOrEqual(0.92);
      expect(e.ajuste).toBeLessThanOrEqual(1.08);
      expect(e.espelhada).toBe(v % 2 === 1);
    }
  });

  it("escolher a espécie grava em plantios e aparece como semente no domingo", async () => {
    await plantar(sync, "t1", "2027-01-10", "araucaria");
    const p = await sync.obter<any>("plantios", idDe(USER, "plantio", "2027-01-10"));
    expect(p).toMatchObject({ rodada: "2027-01-10", especie: "araucaria", temporada_id: "t1" });
    // replantar mantém a variação
    await plantar(sync, "t1", "2027-01-10", "araucaria");
    expect((await sync.obter<any>("plantios", p.id)).variacao).toBe(p.variacao);
    const a = arvoresDaTemporada([res(1, 5, "vencida"), res(2, 0, "em_andamento")], [p], 2);
    expect(a.find((x) => x.atual)).toMatchObject({ fase: "semente", especie: "araucaria" });
  });
});

describe("baú, cupom e loja", () => {
  it("abrir o baú grava o prêmio do sorteio fixo; abrir de novo não muda nada", async () => {
    const domingo = "2027-01-10";
    const premio = sorteioDoBau(USER, domingo);
    await abrirBau(sync, domingo, premio, T1.fim);
    const b1 = await sync.obter<any>("baus", idDe(USER, "bau", domingo));
    await abrirBau(sync, domingo, premio, T1.fim);
    const b2 = await sync.obter<any>("baus", idDe(USER, "bau", domingo));
    expect(b2.aberto_em).toBe(b1.aberto_em);
    expect(b2.premio).toBe(premio);
    expect((await sync.listar("baus")).length).toBe(1);
  });

  it("cupom: metade do preço, arredondada para cima; desfazer o resgate devolve o ouro e o cupom", async () => {
    // procura um domingo em que o sorteio dá cupom
    let domingo = "2027-01-10";
    for (let i = 0; sorteioDoBau(USER, domingo) !== "cupom"; i++) domingo = `2027-0${1 + Math.floor(i / 4)}-${String(3 + (i % 4) * 7).padStart(2, "0")}`;
    const cupomId = (await abrirBau(sync, domingo, "cupom", T1.fim))!;
    const cupom = await sync.obter<any>("cupons", cupomId);
    expect(cupom).toMatchObject({ desconto: 50, valido_ate: "2027-03-27" });
    expect(precoComCupom(80)).toBe(40);
    expect(precoComCupom(75)).toBe(38);

    const rid = await resgatar(sync, "item", precoComCupom(75), cupomId);
    let resgates = await sync.listar<any>("resgates");
    expect(cupomDisponivel(await sync.obter<any>("cupons", cupomId), resgates, "2027-02-01")).toBe(false);
    const regs: Registros = { rotinas: [], registros: [], missoes: [], projetos: [], fases: [], blocos: [], paginas: [], coringas: [] };
    const ouro = (r: any[]) => ouroDaTemporada({ temporada: T1, registros: regs, rodadasVencidas: 0, marcosLiberados: [4], baus: [], resgates: r, hoje: "2027-02-01" });
    expect(ouro(resgates.map((r) => ({ ...r, resgatado_em: "2027-02-01T12:00:00-03:00" }))).saldo).toBe(100 - 38);

    await desfazerResgate(sync, rid, cupomId);
    resgates = await sync.listar<any>("resgates");
    expect(resgates[0].desfeito_em).toBeTruthy();
    expect(ouro(resgates.map((r) => ({ ...r, resgatado_em: "2027-02-01T12:00:00-03:00" }))).saldo).toBe(100);
    expect(cupomDisponivel(await sync.obter<any>("cupons", cupomId), resgates, "2027-02-01")).toBe(true);
    // depois do fim da temporada o cupom não vale mais
    expect(cupomDisponivel(await sync.obter<any>("cupons", cupomId), resgates, "2027-03-28")).toBe(false);
  });

  it("conquista é registrada uma vez só", async () => {
    expect(await registrarConquista(sync, "t1-marco-4", "Marco da semana 4")).toBe(true);
    expect(await registrarConquista(sync, "t1-marco-4", "Marco da semana 4")).toBe(false);
    expect((await sync.listar("conquistas")).length).toBe(1);
  });
});

describe("backup", () => {
  it("baixa todas as tabelas (páginas inclusive) e importa sem duplicar", async () => {
    await sync.gravar("paginas", { id: "p1", data: "2027-01-20", texto: "Acordei cedo.", palavras: 2 });
    await sync.gravar("missoes", { id: "m1", titulo: "Ligar para o contador", status: "entrada", origem: "manual", criado_em: "2027-01-19T10:00:00Z" });
    const b = await exportar(sync);
    expect(b.tabelas.paginas?.[0]).toMatchObject({ id: "p1", texto: "Acordei cedo." });
    expect(Object.keys(b.tabelas)).not.toContain("tokens_captura");
    const texto = JSON.stringify(b);

    // num aparelho vazio, restaura tudo
    (globalThis as any).indexedDB = new IDBFactory();
    const outro = await Sync.abrir(USER, remoto, { autoEnviar: false });
    expect(await importar(outro, lerBackup(texto))).toEqual({ gravadas: 2, iguais: 0 });
    expect((await outro.obter<any>("missoes", "m1")).criado_em).toBe((await sync.obter<any>("missoes", "m1")).criado_em);
    // importar de novo não duplica nada
    expect(await importar(outro, lerBackup(texto))).toEqual({ gravadas: 0, iguais: 2 });
    expect((await outro.listar("missoes")).length).toBe(1);
  });

  it("recusa arquivo que não é backup", () => {
    expect(() => lerBackup('{"a":1}')).toThrow(/não é um backup/);
  });
});

describe("captura", () => {
  it("token aleatório de 43 caracteres; o servidor guarda só o SHA-256 em hexadecimal", async () => {
    const t = novoToken();
    expect(t).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(novoToken()).not.toBe(t);
    expect(await sha256("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});
