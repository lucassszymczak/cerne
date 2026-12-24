// Etapa 8e: Dinheiro (quanto falta, R$ por mês nos meses que restam, arredondamento,
// um lançamento por mês e o prazo de correção) e a janela da Revisão do mês.
import { describe, expect, it } from "vitest";
import {
  FRASE_POUCOS_MESES, dinheiroMesAMes, janelaDaRevisao, leituraDoDinheiro, mesesParaLancar, planoDinheiro, podeLancar, revisaoEditavel,
} from "../../src/jogo";

describe("dinheiro", () => {
  it("quanto falta e R$ por mês: com o mês atual lançado, conta os meses depois dele", () => {
    const p = planoDinheiro(24000, [{ mes: "2027-01-01", guardado: "1800.00" }], "2027-01-20");
    expect(p).toMatchObject({ guardado: 1800, faltam: 22200, meses: 11, porMes: 2018, periodo: "de fevereiro a dezembro" });
    expect(Math.floor(p.pct)).toBe(7);
  });

  it("sem lançamento no mês atual, inclui o mês atual", () => {
    const p = planoDinheiro(24000, [{ mes: "2027-01-01", guardado: 1800 }], "2027-02-10");
    expect(p).toMatchObject({ meses: 11, porMes: 2018, periodo: "de fevereiro a dezembro" });
    expect(planoDinheiro(1000, [], "2027-12-05")).toMatchObject({ meses: 1, porMes: 1000, periodo: "em dezembro" });
  });

  it("arredonda para o real mais próximo e não conta outros anos", () => {
    expect(planoDinheiro(1000, [{ mes: "2026-12-01", guardado: 500 }], "2027-01-03").porMes).toBe(83); // 1000 / 12 = 83,33
    expect(planoDinheiro(1010, [], "2027-01-03").porMes).toBe(84); // 84,17
    expect(planoDinheiro(1000, [{ mes: "2027-12-01", guardado: 1 }], "2027-12-20")).toMatchObject({ meses: 0, porMes: null });
    expect(planoDinheiro(1000, [{ mes: "2027-03-01", guardado: 1200 }], "2027-03-20")).toMatchObject({ faltam: 0, porMes: 0, pct: 100 });
  });

  it("um lançamento por mês, corrigível até o fim do mês seguinte", () => {
    expect(podeLancar("2027-01-01", "2027-01-20")).toBe(true);
    expect(podeLancar("2027-01-01", "2027-02-28")).toBe(true);
    expect(podeLancar("2027-01-01", "2027-03-01")).toBe(false);
    expect(podeLancar("2027-02-01", "2027-01-31")).toBe(false); // o mês ainda não chegou
    expect(podeLancar("2026-12-01", "2027-01-31")).toBe(true);
    expect(mesesParaLancar("2027-01-20")).toEqual(["2026-12-01", "2027-01-01"]);
    expect(dinheiroMesAMes([{ mes: "2027-01-01", guardado: 1800 }], 2027).slice(0, 2)).toEqual([1800, null]);
  });

  it("leitura só descreve, e pede mais meses antes de 3", () => {
    expect(leituraDoDinheiro([{ mes: "2027-01-01", guardado: 1800 }], 2027)).toBe(FRASE_POUCOS_MESES);
    const l = [{ mes: "2027-01-01", guardado: 1800 }, { mes: "2027-02-01", guardado: 2400 }, { mes: "2027-03-01", guardado: 1500 }];
    expect(leituraDoDinheiro(l, 2027)).toBe("Você guardou em média R$ 1.900 por mês nos 3 meses lançados. O maior foi fevereiro (R$ 2.400).");
  });
});

describe("revisão do mês", () => {
  it("abre nos 2 últimos dias e nos 5 primeiros do mês seguinte; só a da janela se edita", () => {
    expect(janelaDaRevisao("2027-01-29").aberta).toBe(false);
    expect(janelaDaRevisao("2027-01-30")).toMatchObject({ aberta: true, mes: "2027-01-01" });
    expect(janelaDaRevisao("2027-02-05")).toMatchObject({ aberta: true, mes: "2027-01-01" });
    expect(janelaDaRevisao("2027-02-06")).toMatchObject({ aberta: false, abreEm: "2027-02-27" });
    expect(revisaoEditavel("2027-01-01", "2027-02-03")).toBe(true);
    expect(revisaoEditavel("2026-12-01", "2027-02-03")).toBe(false);
    expect(revisaoEditavel("2027-01-01", "2027-01-20")).toBe(false);
  });
});
