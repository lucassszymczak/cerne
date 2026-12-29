// Novo Cerne, Etapa 3: regras da Vida (nota por área e mês) e o ritmo das metas.
import { describe, expect, it } from "vitest";
import {
  areaQueMaisCaiu, conclusaoDaVida, mesAnteriorAvaliado, mesesAvaliados, mudancaDaArea, notaDeVida, notaDoMes, notasDoMes,
  noRitmo, riscoDoAno, tituloDoAno, AREAS, type AvaliacaoVida,
} from "../../src/jogo";

const mes = (m: string, notas: number[]): AvaliacaoVida[] => AREAS.slice(0, notas.length).map((area, i) => ({ mes: m, area, nota: notas[i] }));

describe("Vida", () => {
  const dez = mes("2026-12-01", [6, 7, 5, 6, 8, 8, 6, 7]);
  const jan = mes("2027-01-01", [8, 7, 6, 4, 8, 6, 7, 7]);

  it("a nota do mês é a média × 10, arredondada, e só existe com as 8 áreas", () => {
    expect(notaDoMes(notasDoMes(jan, "2027-01-01"))).toBe(66);
    expect(notaDoMes(notasDoMes(jan.slice(0, 5), "2027-01-01"))).toBeNull();
  });

  it("dar nota no mês de agora não muda os meses anteriores", () => {
    const antes = notasDoMes([...dez], "2026-12-01");
    const depois = notasDoMes([...dez, ...jan, { mes: "2027-01-01", area: "trabalho", nota: 2 }], "2026-12-01");
    expect(depois).toEqual(antes);
    expect(notaDeVida([...dez, ...jan.slice(0, 3)], "2027-01-21")).toEqual({ nota: 66, avaliadas: 8, total: 8 });
  });

  it("o mês anterior avaliado é o da linha pontilhada, pulando meses sem nota", () => {
    const out = mes("2026-10-01", [5]);
    expect(mesAnteriorAvaliado([...out, ...jan], "2027-01-01")).toBe("2026-10-01");
    expect(mesAnteriorAvaliado(jan, "2027-01-01")).toBeNull();
    expect(mesesAvaliados([...out, ...dez, ...jan, ...mes("2027-02-01", [5])], "2027-01-21")).toEqual(["2027-01-01", "2026-12-01", "2026-10-01"]);
  });

  it("a mudança de cada área é escrita", () => {
    expect(mudancaDaArea(8, 7)).toBe("subiu 1");
    expect(mudancaDaArea(5, 7)).toBe("caiu 2");
    expect(mudancaDaArea(7, 7)).toBe("igual à última");
    expect(mudancaDaArea(undefined, 6)).toBe("última: 6");
    expect(mudancaDaArea(6, undefined)).toBe("");
  });

  it("a área que mais caiu; empate fica com a primeira na ordem fixa", () => {
    const a = notasDoMes(jan, "2027-01-01"), p = notasDoMes(dez, "2026-12-01");
    expect(areaQueMaisCaiu(a, p)).toEqual({ area: "corpo", queda: 2 });
    expect(areaQueMaisCaiu({ trabalho: 5, corpo: 5 }, { trabalho: 6, corpo: 6 })).toEqual({ area: "trabalho", queda: 1 });
    expect(areaQueMaisCaiu(p, p)).toBeNull();
  });

  it("a conclusão: faltam N, depois a área que caiu ou nenhuma", () => {
    const p = notasDoMes(dez, "2026-12-01");
    expect(conclusaoDaVida(notasDoMes(jan.slice(0, 5), "2027-01-01"), p).frase).toBe("Faltam 3 para fechar a avaliação do mês.");
    expect(conclusaoDaVida(notasDoMes(jan.slice(0, 7), "2027-01-01"), p).frase).toBe("Falta 1 para fechar a avaliação do mês.");
    expect(conclusaoDaVida(notasDoMes(jan, "2027-01-01"), p)).toMatchObject({ tipo: "caiu", area: "corpo" });
    expect(conclusaoDaVida(p, p).frase).toBe("Nenhuma área caiu desde a última avaliação.");
    expect(conclusaoDaVida(p, {}).tipo).toBe("nenhuma");
  });
});

describe("Meu 2027: ritmo das metas", () => {
  it("o risco é dia do ano ÷ dias do ano", () => {
    expect(riscoDoAno("2027-01-01")).toBeCloseTo(100 / 365);
    expect(riscoDoAno("2027-12-31")).toBe(100);
    expect(riscoDoAno("2028-12-31")).toBe(100);
  });
  it("no ritmo se a % alcança o risco; o título conta", () => {
    const r = riscoDoAno("2027-01-21");
    expect(noRitmo(r, "2027-01-21")).toBe(true);
    expect(noRitmo(r - 0.01, "2027-01-21")).toBe(false);
    expect(tituloDoAno([6, 8, 8, 9, 6, 4], "2027-01-21")).toBe("5 de 6 metas no ritmo.");
    expect(tituloDoAno([], "2027-01-21")).toBe("Crie sua primeira meta de 2027.");
  });
});
