// Etapa 8c: cada contagem, a projeção só com 28 dias e o anel da área como média.
import { describe, expect, it } from "vitest";
import { anelDaArea, porcentagemDaMeta, progressoDaMeta, projecaoDaMeta, somarDias, type FontesMeta, type Meta } from "../../src/jogo";

const HOJE = "2027-03-01";
const meta = (p: Partial<Meta>): Meta => ({ id: "m", ano: 2027, area: "corpo", titulo: "t", contagem: "manual", alvo: 100, progresso_manual: 0, ...p });
const reg = (rotina_id: string, data: string, versao: "completa" | "minima" = "completa", quantidade: number | null = null) =>
  ({ rotina_id, data, versao, quantidade, atualizado_em: data });
const vazio: FontesMeta = { registros: [], blocos: [], dinheiro: [], projetos: [] };

describe("contagens", () => {
  it("rotina_dias conta dias com registro (mínima ou completa), só no ano da meta e até hoje", () => {
    const f = { ...vazio, registros: [reg("t", "2026-12-31"), reg("t", "2027-01-02"), reg("t", "2027-01-03", "minima"), reg("t", "2027-01-03"), reg("x", "2027-01-04"), reg("t", "2027-03-02")] };
    expect(progressoDaMeta(meta({ contagem: "rotina_dias", rotina_id: "t" }), f, HOJE)).toBe(2);
  });
  it("rotina_soma soma as quantidades", () => {
    const f = { ...vazio, registros: [reg("l", "2027-01-02", "completa", 20), reg("l", "2027-01-03", "minima", 5), reg("l", "2026-12-30", "completa", 99)] };
    expect(progressoDaMeta(meta({ contagem: "rotina_soma", rotina_id: "l" }), f, HOJE)).toBe(25);
  });
  it("foco_horas soma os minutos válidos dos blocos concluídos da área da meta ÷ 60", () => {
    const b = (area: string, inicio: string, min: number, concluido = true) => ({ area, inicio, termino_previsto: inicio, concluido, minutos_validos: min, atualizado_em: inicio }) as never;
    const f = { ...vazio, blocos: [b("trabalho", "2027-01-05T09:00:00-03:00", 90), b("trabalho", "2027-01-06T09:00:00-03:00", 45), b("corpo", "2027-01-06T10:00:00-03:00", 90), b("trabalho", "2027-01-07T09:00:00-03:00", 30, false)] };
    expect(progressoDaMeta(meta({ contagem: "foco_horas", area: "trabalho" }), f, HOJE)).toBe(2.25);
  });
  it("dinheiro soma os meses do ano", () => {
    const f = { ...vazio, dinheiro: [{ mes: "2027-01-01", guardado: "1800.00" }, { mes: "2027-02-01", guardado: 2000 }, { mes: "2026-12-01", guardado: 500 }] };
    expect(progressoDaMeta(meta({ contagem: "dinheiro" }), f, HOJE)).toBe(3800);
  });
  it("projetos conta os concluídos ligados à meta", () => {
    const f = { ...vazio, projetos: [
      { id: "a", status: "concluido", meta_id: "m", concluido_em: "2027-02-01T10:00:00-03:00" },
      { id: "b", status: "ativo", meta_id: "m" },
      { id: "c", status: "concluido", meta_id: "outra", concluido_em: "2027-02-01T10:00:00-03:00" },
    ] };
    expect(progressoDaMeta(meta({ contagem: "projetos" }), f, HOJE)).toBe(1);
  });
  it("manual usa o progresso guardado; a porcentagem para em 100", () => {
    expect(progressoDaMeta(meta({ progresso_manual: "3" }), vazio, HOJE)).toBe(3);
    expect(porcentagemDaMeta(30, 150)).toBe(20);
    expect(porcentagemDaMeta(200, 150)).toBe(100);
  });
});

describe("projeção", () => {
  const diaria = (de: string, n: number) => Array.from({ length: n }, (_, i) => reg("t", somarDias(de, i)));
  it("não aparece com menos de 28 dias de dados", () => {
    const f = { ...vazio, registros: diaria("2027-02-02", 27) }; // 02/02 a 28/02
    expect(projecaoDaMeta(meta({ contagem: "rotina_dias", rotina_id: "t" }), f, "2027-02-28")).toBeNull();
  });
  it("com 28 dias: progresso + ritmo dos últimos 28 dias × dias que faltam", () => {
    // todo dia de 01/01 a 28/01, depois metade dos dias até 25/02
    const regs = [...diaria("2027-01-01", 28), ...Array.from({ length: 14 }, (_, i) => reg("t", somarDias("2027-01-29", i * 2)))];
    const f = { ...vazio, registros: regs };
    const p = projecaoDaMeta(meta({ contagem: "rotina_dias", rotina_id: "t" }), f, "2027-02-25")!;
    // últimos 28 dias (29/01 a 25/02) têm 14 registros: ritmo 0,5/dia; faltam 309 dias
    expect(p).toBeCloseTo(42 + 0.5 * 309, 6);
  });
  it("meta manual não tem projeção", () => {
    expect(projecaoDaMeta(meta({ progresso_manual: 5 }), vazio, HOJE)).toBeNull();
  });
});

describe("anel da área", () => {
  it("é a média das metas não arquivadas do ano", () => {
    const metas = [meta({ id: "a", progresso_manual: 50 }), meta({ id: "b", progresso_manual: 10 }), meta({ id: "c", progresso_manual: 90, arquivada: true }),
      meta({ id: "d", progresso_manual: 90, ano: 2026 }), meta({ id: "e", progresso_manual: 90, area: "fe" })];
    expect(anelDaArea(metas, "corpo", 2027, vazio, HOJE)).toBe(30);
    expect(anelDaArea(metas, "pai", 2027, vazio, HOJE)).toBeNull();
  });
});
