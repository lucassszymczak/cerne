// Janela 1 · J1b: regras dos bilhetes do Mural.
import { describe, expect, it } from "vitest";
import { bilheteConcluido, bilhetesDoDia, bilhetesDoMural, contarFixados, inclinacao, missaoDoBilhete, type Nota } from "../../src/jogo";

const n = (id: string, extra: Partial<Nota> = {}): Nota => ({ id, titulo: `B${id}`, cor: "amarelo", fixada: true, arquivada: false, criado_em: `2027-01-1${id}T10:00:00Z`, ...extra });
const missoes = [{ id: "m1", status: "feita" }, { id: "m2", status: "aberta" }];

describe("bilhetes do Mural", () => {
  const notas = [
    n("1", { data: "2027-01-22", hora: "12:00" }), n("2", { fixada: false }), n("3", { missao_id: "m1" }),
    n("4", { missao_id: "m2", data: "2027-01-20", hora: "14:00", area: "financas" }), n("5", { arquivada: true }), n("6", { data: "2027-01-20" }),
  ];
  it("concluído é só o bilhete cuja missão foi feita", () => {
    expect(bilheteConcluido(notas[2], missoes)).toBe(true);
    expect(bilheteConcluido(notas[3], missoes)).toBe(false);
    expect(bilheteConcluido(notas[0], missoes)).toBe(false);
  });
  it("Fixados e Todos deixam de fora concluídos e arquivados; Próximos vem pela data e hora", () => {
    expect(bilhetesDoMural(notas, missoes, "fixados", null, "proximos").map((x) => x.id)).toEqual(["4", "6", "1"]);
    expect(bilhetesDoMural(notas, missoes, "todos", null, "proximos").map((x) => x.id)).toEqual(["4", "6", "1", "2"]);
    expect(bilhetesDoMural(notas, missoes, "concluidos", null, "proximos").map((x) => x.id)).toEqual(["3"]);
    expect(bilhetesDoMural(notas, missoes, "todos", null, "recentes").map((x) => x.id)).toEqual(["6", "4", "2", "1"]);
    expect(bilhetesDoMural(notas, missoes, "todos", "financas", "proximos").map((x) => x.id)).toEqual(["4"]);
    expect(contarFixados(notas, missoes)).toBe(3);
  });
  it("bilhetes do dia: sem arquivados, fixados primeiro", () => {
    expect(bilhetesDoDia([...notas, n("7", { data: "2027-01-20", fixada: false })], "2027-01-20").map((x) => x.id)).toEqual(["4", "6", "7"]);
  });
  it("a missão do bilhete leva título, área, dia (ou hoje), hora e o aviso", () => {
    expect(missaoDoBilhete({ titulo: " Ligar ", area: "financas", data: null, hora: "14:00:00", antecedencia_min: 10 }, "2027-01-20", "x"))
      .toEqual({ id: "x", titulo: "Ligar", area: "financas", data_planejada: "2027-01-20", hora: "14:00", status: "aberta", origem: "manual", antecedencia_min: 10 });
    expect(missaoDoBilhete({ titulo: "Sem hora", data: "2027-01-23", antecedencia_min: 10 }, "2027-01-20", "y").antecedencia_min).toBeNull();
  });
  it("a inclinação é fixa para cada bilhete e pequena", () => {
    expect(inclinacao("abc")).toBe(inclinacao("abc"));
    for (const id of ["a", "b", "c", "d", "e", "f"]) expect(Math.abs(inclinacao(id))).toBeLessThanOrEqual(2.5);
  });
});
