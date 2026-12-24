// Janela 1 · J1c: regras das contas do mês.
import { describe, expect, it } from "vitest";
import { contasDevidas, contasDoMes, diaDoAviso, linhaDaConta, missaoDaConta, proximosAvisos, vencimentoNoMes, avisoDaMissao, type Conta } from "../../src/jogo";
import { idDe } from "../../src/app/ids";
import { idDe as idDoServidor } from "../../supabase/functions/_compartilhado/ids.ts";

const U = "00000000-0000-4000-8000-0000000000aa";
const conta = (extra: Partial<Conta> = {}): Conta => ({ id: "c0000000-0000-4000-8000-000000000001", nome: "Internet", dia_vencimento: 25, valor: 120, avisar_dias: 2, hora_aviso: "09:00:00", ativa: true, ...extra });
const em = (iso: string) => new Date(iso); // horário de São Paulo: -03:00

describe("vencimento e aviso", () => {
  it("dia 31 em fevereiro vira 28 (e 29 no bissexto)", () => {
    expect(vencimentoNoMes(31, "2027-02-01")).toBe("2027-02-28");
    expect(vencimentoNoMes(31, "2028-02-01")).toBe("2028-02-29");
    expect(vencimentoNoMes(30, "2027-04-01")).toBe("2027-04-30");
    expect(vencimentoNoMes(31, "2027-04-01")).toBe("2027-04-30");
  });
  it("o aviso pode cair no mês anterior", () => {
    expect(diaDoAviso(conta({ dia_vencimento: 2, avisar_dias: 5 }), "2027-02-01")).toBe("2027-01-28");
    expect(diaDoAviso(conta(), "2027-01-01")).toBe("2027-01-23");
  });
  it("próximos avisos: 23 jan, 23 fev, 23 mar", () => {
    expect(proximosAvisos(conta(), "2027-01-20")).toEqual(["2027-01-23", "2027-02-23", "2027-03-23"]);
    expect(proximosAvisos(conta(), "2027-01-24")).toEqual(["2027-02-23", "2027-03-23", "2027-04-23"]);
  });
});

describe("a missão Pagar <nome>", () => {
  it("nasce no dia do aviso, em Finanças, com aviso na hora e sem o valor", () => {
    const m = missaoDaConta(conta(), "2027-01-01", U);
    expect(m).toEqual({
      id: idDe(U, "conta", conta().id, "2027-01-01"), titulo: "Pagar Internet", area: "financas", status: "aberta", origem: "recorrente",
      conta_id: conta().id, competencia: "2027-01-01", data_planejada: "2027-01-23", hora: "09:00", antecedencia_min: 0,
      lembrar_em: "2027-01-23T12:00:00.000Z", notas: "vence dia 25",
    });
    expect(JSON.stringify(m)).not.toMatch(/120/);
    const aviso = avisoDaMissao(m, em("2027-01-23T09:00:00-03:00"), 25)!;
    expect(aviso).toMatchObject({ titulo: "Pagar Internet", corpo: "vence dia 25" });
    expect(JSON.stringify(aviso)).not.toMatch(/120|R\$/);
  });
  it("o idDe do app é igual ao do servidor", () => {
    expect(idDe(U, "conta", "x", "2027-01-01")).toBe(idDoServidor(U, "conta", "x", "2027-01-01"));
    expect(idDe(U, "conta", "x", "2027-01-01")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});

describe("quando a missão deve existir", () => {
  it("antes do aviso não; no minuto do aviso sim; até o vencimento", () => {
    expect(contasDevidas([conta()], em("2027-01-23T08:59:00-03:00"))).toEqual([]);
    expect(contasDevidas([conta()], em("2027-01-23T09:00:00-03:00")).map((d) => d.competencia)).toEqual(["2027-01-01"]);
    expect(contasDevidas([conta()], em("2027-01-25T23:00:00-03:00")).map((d) => d.competencia)).toEqual(["2027-01-01"]);
  });
  it("conta criada depois do vencimento começa no mês seguinte", () => {
    expect(contasDevidas([conta()], em("2027-01-26T10:00:00-03:00"))).toEqual([]);
    expect(contasDevidas([conta()], em("2027-02-23T09:00:00-03:00")).map((d) => d.competencia)).toEqual(["2027-02-01"]);
  });
  it("aviso no mês anterior: a missão de fevereiro nasce em janeiro", () => {
    const c = conta({ dia_vencimento: 2, avisar_dias: 5 });
    expect(contasDevidas([c], em("2027-01-28T09:00:00-03:00")).map((d) => d.competencia)).toEqual(["2027-02-01"]);
  });
  it("conta pausada não cria missão", () => {
    expect(contasDevidas([conta({ ativa: false })], em("2027-01-24T10:00:00-03:00"))).toEqual([]);
  });
});

describe("a linha da conta em Dinheiro", () => {
  const agora = em("2027-01-20T10:00:00-03:00");
  it("paga, missão aberta (vence hoje), por vir e ainda aberta, sem cobrança", () => {
    const clube = conta({ id: "a", nome: "Clube", dia_vencimento: 7, valor: 180 });
    const energia = conta({ id: "b", nome: "Energia", dia_vencimento: 20, valor: 310 });
    const internet = conta({ id: "c" });
    const agua = conta({ id: "d", nome: "Água", dia_vencimento: 10, valor: 90 });
    const missoes = [
      { id: "m1", status: "feita", conta_id: "a", competencia: "2027-01-01", data_planejada: "2027-01-05", feita_em: "2027-01-05T15:00:00-03:00" },
      { id: "m2", status: "aberta", conta_id: "b", competencia: "2027-01-01", data_planejada: "2027-01-18" },
      { id: "m3", status: "aberta", conta_id: "d", competencia: "2027-01-01", data_planejada: "2027-01-08" },
    ];
    expect(linhaDaConta(clube, "2027-01-01", missoes, agora).texto).toBe("dia 7 · paga em 05/01");
    expect(linhaDaConta(energia, "2027-01-01", missoes, agora).texto).toBe("dia 20 · vence hoje · missão aberta desde 18/01");
    expect(linhaDaConta(internet, "2027-01-01", missoes, agora).texto).toBe("dia 25 · aviso em 23/01, 09:00");
    expect(linhaDaConta(agua, "2027-01-01", missoes, agora).texto).toBe("dia 10 · ainda aberta");
    const mes = contasDoMes([internet, energia, clube, agua], missoes, agora);
    expect(mes.linhas.map((l) => l.conta.nome)).toEqual(["Clube", "Água", "Energia", "Internet"]);
    expect([mes.total, mes.pago, mes.aPagar, mes.pagas]).toEqual([700, 180, 520, 1]);
    for (const l of mes.linhas) expect(l.texto).not.toMatch(/atrasad|cobran|multa/i);
  });
  it("pausada sem missão fica fora dos totais", () => {
    const mes = contasDoMes([conta({ ativa: false })], [], agora);
    expect(mes.linhas).toEqual([]);
    expect(mes.pausadas.map((c) => c.nome)).toEqual(["Internet"]);
  });
});
