// Etapa 8d: consistência do mês (estados de cada célula, % por cartão e por dia,
// cartão criado no meio do mês, leitura e comparação). Nada de "melhor sequência".
import { describe, expect, it } from "vitest";
import * as motor from "../../src/jogo";
import {
  cartaoDaRotina, comparacaoDeMeses, consistenciaDoMes, leituraDoMes, mesAnterior, pctDoDia,
  type DadosCartao, type Registros, type RotinaCartao,
} from "../../src/jogo";

const HOJE = "2027-01-20";
const r = (x: Partial<RotinaCartao> & Pick<RotinaCartao, "id" | "nome">): RotinaCartao =>
  ({ area: "corpo", conta_para_o_dia: false, ativa: true, criado_em: "2026-12-01T08:00:00-03:00", ...x });
const TREINO = r({ id: "treino", nome: "Treino" });
const LEITURA = r({ id: "leitura", nome: "Leitura", unidade: "paginas", quantidade_completa: 20, quantidade_minima: 2 });
const AGUA = r({ id: "agua", nome: "Água", unidade: "copos", quantidade_completa: 8, quantidade_minima: 4, criado_em: "2027-01-11T08:00:00-03:00" });
const base = (): Registros => ({ rotinas: [TREINO, LEITURA, AGUA], versoes: [], registros: [], missoes: [], projetos: [], fases: [], blocos: [], paginas: [], coringas: [] });
const marca = (reg: Registros, id: string, dia: string, versao: "completa" | "minima" = "completa", quantidade: number | null = null) =>
  reg.registros.push({ rotina_id: id, data: dia, versao, quantidade, atualizado_em: `${dia}T09:00:00-03:00` });
const dados = (reg: Registros): DadosCartao => ({ registros: reg, metaFocoMin: 90 });
const cartoes = [TREINO, LEITURA, AGUA].map(cartaoDaRotina);

describe("consistência do mês", () => {
  const reg = base();
  for (let d = 1; d <= 19; d++) {
    const dia = `2027-01-${String(d).padStart(2, "0")}`;
    if (d % 2 === 1) marca(reg, "treino", dia); // ímpares: 10 de 19
    marca(reg, "leitura", dia, d <= 10 ? "completa" : "minima", d <= 10 ? 20 : 5); // todo dia
    if (d >= 11 && d !== 15) marca(reg, "agua", dia, "completa", 8); // desde a criação, menos 15
  }
  marca(reg, "leitura", HOJE, "completa", 20);
  const c = consistenciaDoMes(cartoes, dados(reg), "2027-01", HOJE);

  it("estados de cada célula: cheio, meio, vazio, hoje, futuro e antes de existir", () => {
    const l = (id: string) => c.linhas.find((x) => x.cartao.id === id)!;
    const e = (id: string, dia: number) => l(id).celulas[dia - 1].estado;
    expect([e("treino", 1), e("treino", 2), e("leitura", 11), e("leitura", 3)]).toEqual(["cheio", "vazio", "meio", "cheio"]);
    expect([e("treino", 20), e("leitura", 20), e("treino", 21)]).toEqual(["hoje", "cheio", "futuro"]);
    expect([e("agua", 10), e("agua", 11), e("agua", 15)]).toEqual(["antes", "cheio", "vazio"]);
  });

  it("% do cartão conta só dias completos e só desde a criação (pela versão)", () => {
    const pct = Object.fromEntries(c.linhas.map((x) => [x.cartao.id, [x.feitos, x.contados]]));
    expect(pct).toEqual({ treino: [10, 19], leitura: [19, 19], agua: [8, 9] });
    expect(c.linhas.find((x) => x.cartao.id === "agua")!.pct).toBeCloseTo((8 / 9) * 100);
  });

  it("% do dia é cartões feitos ÷ cartões que existiam; conta os dias com 80% ou mais", () => {
    expect(pctDoDia(c, "2027-01-02")).toBe(50); // leitura sim, treino não, água não existia
    expect(pctDoDia(c, "2027-01-11")).toBe(100);
    expect(pctDoDia(c, "2027-01-12")).toBeCloseTo((2 / 3) * 100);
    expect(pctDoDia(c, HOJE)).toBeNull(); // hoje ainda não fechou
    // ímpares até 10 (5 dias, 100%) + ímpares de 11 a 19 menos o 15 (4 dias, 100%) = 9
    expect([c.diasFortes, c.diasContados]).toEqual([9, 19]);
    expect(c.media).toBeCloseTo(((10 / 19) + 1 + (8 / 9)) / 3 * 100);
  });

  it("leitura do mês: o mais firme e o que mais oscila; com menos de 7 dias, nada", () => {
    expect(leituraDoMes(c)).toBe("Leitura é o cartão mais firme do mês (100%). Treino é o que mais oscila (52%).");
    expect(leituraDoMes(consistenciaDoMes(cartoes, dados(reg), "2027-01", "2027-01-06"))).toBeNull();
  });

  it("comparação com o mês anterior; cartão que não existia fica sem número", () => {
    const anterior = consistenciaDoMes(cartoes, dados(reg), mesAnterior("2027-01"), HOJE);
    expect(mesAnterior("2027-01")).toBe("2026-12");
    const comp = comparacaoDeMeses(c, anterior);
    expect(comp.find((x) => x.cartao.id === "agua")!.anterior).toBeNull();
    expect(comp.find((x) => x.cartao.id === "treino")!.anterior).toBe(0);
  });

  it("não existe conta de melhor sequência", () => {
    expect(Object.keys(motor).filter((k) => /sequencia|seguid|streak/i.test(k))).toEqual([]);
  });
});
