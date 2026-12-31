// Novo Cerne: anel do dia (docs/novo-cerne.md, seção 8 e teste 1).
import { describe, expect, it } from "vitest";
import { anelDoDia, cartaoDaRotina, fraseDoAnel, faltamNoDia, horaEmSaoPaulo, porDoSolDosCampos, quandoComeca, tituloDoAnel, luzDoRelogio, type DadosCartao, type Missao, type Registros, type RotinaCartao } from "../../src/jogo";

const HOJE = "2027-01-20";
const r = (x: Partial<RotinaCartao> & Pick<RotinaCartao, "id" | "nome">): RotinaCartao =>
  ({ area: "corpo", conta_para_o_dia: false, ativa: true, criado_em: "2027-01-01T08:00:00-03:00", ...x });
const TREINO = r({ id: "treino", nome: "Treino" });
const AGUA = r({ id: "agua", nome: "Água", unidade: "copos", quantidade_completa: 8, quantidade_minima: 4 });
const SONO = r({ id: "sono", nome: "Sono", unidade: "min", quantidade_completa: 420, quantidade_minima: 360 });
const DOCE = r({ id: "doce", nome: "Dias sem doce", tipo: "evitar" });
const base = (): Registros => ({ rotinas: [TREINO, AGUA, SONO, DOCE], versoes: [], registros: [], missoes: [], projetos: [], fases: [], blocos: [], paginas: [], coringas: [] });
const dados = (reg: Registros): DadosCartao => ({ registros: reg, metaFocoMin: 90 });
const marca = (reg: Registros, id: string, versao: "completa" | "minima", quantidade: number | null = null) =>
  reg.registros.push({ rotina_id: id, data: HOJE, versao, quantidade, atualizado_em: `${HOJE}T09:00:00-03:00` });
const m = (status: string) => ({ id: status + Math.random(), status } as unknown as Missao);
const CARTOES = [TREINO, AGUA, SONO, DOCE].map(cartaoDaRotina);

describe("anelDoDia", () => {
  it("todos os itens têm o mesmo peso", () => {
    const reg = base();
    marca(reg, "treino", "completa");
    const a = anelDoDia(CARTOES, dados(reg), [m("feita"), m("aberta"), null], HOJE);
    // 6 itens (4 cartões + 2 missões), 2 feitos → 33%
    expect(a).toEqual({ pct: 33, faltam: 4, total: 6 });
  });
  it("água e sono contam em parte; a mínima do sim ou não vale 1", () => {
    const reg = base();
    marca(reg, "agua", "minima", 4); // 4 de 8 = 0,5
    marca(reg, "sono", "minima", 210); // 210 de 420 = 0,5
    marca(reg, "treino", "minima"); // 1
    const a = anelDoDia(CARTOES, dados(reg), [], HOJE);
    expect(a.pct).toBe(Math.round((0.5 + 0.5 + 1 + 0) / 4 * 100));
    expect(a.faltam).toBe(3);
  });
  it("dia difícil: a meta da quantidade vira a mínima", () => {
    const reg = base();
    marca(reg, "agua", "minima", 4);
    const normal = anelDoDia(CARTOES.slice(1, 2), dados(reg), [], HOJE);
    const dificil = anelDoDia(CARTOES.slice(1, 2), dados(reg), [], HOJE, true);
    expect(normal.pct).toBe(50);
    expect(dificil).toEqual({ pct: 100, faltam: 0, total: 1 });
  });
  it("lugar vazio do Top 3 não conta; sem itens dá 0 de 0", () => {
    expect(anelDoDia([], dados(base()), [null, null, null], HOJE)).toEqual({ pct: 0, faltam: 0, total: 0 });
    expect(anelDoDia([], dados(base()), [m("feita"), null, null], HOJE)).toEqual({ pct: 100, faltam: 0, total: 1 });
  });
});

describe("frase e paisagem", () => {
  it("as frases do topo", () => {
    expect(fraseDoAnel({ pct: 0, faltam: 0, total: 0 })).toBe("Escolha seu Top 3.");
    expect(fraseDoAnel({ pct: 0, faltam: 9, total: 9 })).toBe("Dia novo. Faltam 9.");
    expect(fraseDoAnel({ pct: 23, faltam: 9, total: 12 })).toBe("Em movimento. Faltam 9.");
    expect(fraseDoAnel({ pct: 80, faltam: 1, total: 5 })).toBe("Passou da metade. Falta 1.");
    expect(fraseDoAnel({ pct: 50, faltam: 5, total: 10 })).toBe("Metade do dia. Faltam 5.");
    expect(fraseDoAnel({ pct: 100, faltam: 0, total: 5 })).toBe("Dia completo.");
  });
  it("luz pelo relógio: reta entre os pontos da tabela, hora de São Paulo", () => {
    expect(luzDoRelogio(0)).toEqual({ dia: 0, noite: .9, quente: 0 });
    expect(luzDoRelogio(12)).toEqual({ dia: 1, noite: 0, quente: 0 });
    expect(luzDoRelogio(18.75)).toEqual({ dia: .2, noite: .3, quente: 1 });
    expect(luzDoRelogio(24)).toEqual({ dia: 0, noite: .9, quente: 0 });
    // reta entre os pontos: 7h fica a 1/3 entre 6,5 e 8
    const s7 = luzDoRelogio(7);
    expect(s7.dia).toBeCloseTo(.2); expect(s7.noite).toBeCloseTo(.1333, 3); expect(s7.quente).toBeCloseTo(.1333, 3);
    expect(luzDoRelogio(2.5).noite).toBeCloseTo(.76);
    expect(luzDoRelogio(23.75)).toEqual(luzDoRelogio(-0.25));
    expect(horaEmSaoPaulo(new Date("2027-01-20T13:30:00Z"))).toBe(10.5);
    expect(horaEmSaoPaulo(new Date("2027-01-21T02:15:00Z"))).toBe(23.25);
  });
});

import { anelDoAno, deitarPelasHoras } from "../../src/jogo";
describe("barra do ano e sono", () => {
  it("um valor por dia, de 1º de janeiro até hoje", () => {
    const reg = base();
    marca(reg, "treino", "completa");
    const v = anelDoAno(CARTOES.slice(0, 1), dados(reg), () => [], HOJE);
    expect(v).toHaveLength(20);
    expect(v[19]).toBe(100);
    expect(v[18]).toBe(0);
  });
  it("arrastar mantém o acordar e calcula o deitar", () => {
    expect(deitarPelasHoras("06:30", 450)).toBe("23:00");
    expect(deitarPelasHoras("06:00", 270)).toBe("01:30");
  });
});

import { statusDoDia, xpDoDia } from "../../src/jogo";
describe("o anel não muda o jogo (teste 2)", () => {
  it("mesmos registros antes e depois; dia vencido e XP iguais", () => {
    const reg = base();
    marca(reg, "agua", "minima", 4);
    marca(reg, "treino", "completa");
    const copia = JSON.parse(JSON.stringify(reg));
    const antes = { s: statusDoDia(reg, HOJE), x: xpDoDia(reg, HOJE) };
    anelDoDia(CARTOES, dados(reg), [m("feita")], HOJE, true);
    anelDoAno(CARTOES, dados(reg), () => [], HOJE, true);
    expect(reg).toEqual(copia);
    expect({ s: statusDoDia(reg, HOJE), x: xpDoDia(reg, HOJE) }).toEqual(antes);
  });
  it("topo do Hoje: título sem o Faltam, a linha de baixo e o A seguir", () => {
    expect(tituloDoAnel({ pct: 30, faltam: 5, total: 9 })).toBe("Em movimento.");
    expect(tituloDoAnel({ pct: 80, faltam: 1, total: 5 })).toBe("Passou da metade.");
    expect(tituloDoAnel({ pct: 100, faltam: 0, total: 5 })).toBe("Dia completo.");
    expect(tituloDoAnel({ pct: 0, faltam: 0, total: 0 })).toBe("Escolha seu Top 3.");
    expect(faltamNoDia({ pct: 30, faltam: 5, total: 9 })).toBe("Faltam 5 de 9 no seu dia");
    expect(faltamNoDia({ pct: 90, faltam: 1, total: 9 })).toBe("Falta 1 de 9 no seu dia");
    expect(faltamNoDia({ pct: 100, faltam: 0, total: 9 })).toBe("Tudo feito por hoje");
    expect(faltamNoDia({ pct: 0, faltam: 0, total: 0 })).toBe("");
    expect(quandoComeca(600, 660, 620)).toBe("agora");
    expect(quandoComeca(640, 700, 620)).toBe("em 20 min");
    expect(quandoComeca(680, 700, 620)).toBe("em 1 hora");
    expect(quandoComeca(860, 900, 620)).toBe("em 4 horas");
    expect(quandoComeca(830, 900, 620)).toBe("em 3h30"); // de 1 hora em diante, com os minutos
    expect(quandoComeca(685, 700, 620)).toBe("em 1h05");
  });
  it("pôr do sol dos Campos: 0 até 16h, reta até 1 às 17h30, 1 dali em diante", () => {
    expect(porDoSolDosCampos(12)).toBe(0);
    expect(porDoSolDosCampos(16)).toBe(0);
    expect(porDoSolDosCampos(16.75)).toBe(.5);
    expect(porDoSolDosCampos(17.5)).toBe(1);
    expect(porDoSolDosCampos(21.5)).toBe(1);
    expect(porDoSolDosCampos(23.99)).toBe(1);
    expect(porDoSolDosCampos(3)).toBe(0);
  });
});
