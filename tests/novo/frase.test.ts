// Novo Cerne, teste 3: entenderFrase (formatos de hora e dia, várias frases, viradas).
import { describe, expect, it } from "vitest";
import { entenderFrase, resumoDaFrase } from "../../src/jogo";

const QUA = "2027-01-20"; // quarta-feira

describe("entenderFrase", () => {
  it("o exemplo do Lucas: um compromisso e um item na Caixa de entrada", () => {
    expect(entenderFrase("dentista ter 16h, ligar pro pai", QUA)).toEqual([
      { titulo: "Dentista", tipo: "compromisso", dia: "2027-01-26", hora: "16:00" },
      { titulo: "Ligar pro pai", tipo: "entrada", dia: null, hora: null },
    ]);
  });
  it("formatos de hora: 16h, 16h30, 16:30, às 16h, 9h", () => {
    const h = (t: string) => entenderFrase(t, QUA)[0].hora;
    expect([h("reunião 16h"), h("reunião 16h30"), h("reunião 16:30"), h("reunião às 16h"), h("café 9h"), h("café as 7:05")])
      .toEqual(["16:00", "16:30", "16:30", "16:00", "09:00", "07:05"]);
    expect(entenderFrase("reunião às 16h", QUA)[0].titulo).toBe("Reunião");
  });
  it("hora sem dia é hoje; hora inválida fica no título", () => {
    expect(entenderFrase("treino 18h", QUA)[0]).toMatchObject({ tipo: "compromisso", dia: QUA });
    expect(entenderFrase("ver 25h", QUA)[0]).toMatchObject({ tipo: "entrada", titulo: "Ver 25h" });
  });
  it("dias: hoje, amanhã, dia 25 e os dias da semana (curto, por extenso, com -feira)", () => {
    const d = (t: string) => entenderFrase(t, QUA)[0].dia;
    expect(d("pagar hoje")).toBe(QUA);
    expect(d("pagar amanhã")).toBe("2027-01-21");
    expect(d("pagar amanha")).toBe("2027-01-21");
    expect(d("pagar dia 25")).toBe("2027-01-25");
    expect(d("feira sábado")).toBe("2027-01-23");
    expect(d("feira sab")).toBe("2027-01-23");
    expect(d("missa domingo")).toBe("2027-01-24");
    expect(d("reunião segunda-feira")).toBe("2027-01-25");
    expect(d("reunião sexta")).toBe("2027-01-22");
    expect(d("reunião terça-feira 10h")).toBe("2027-01-26");
  });
  it("dia da semana igual ao de hoje vai para a semana que vem", () => {
    expect(entenderFrase("aula qua", QUA)[0].dia).toBe("2027-01-27");
    expect(entenderFrase("aula quarta-feira", QUA)[0].dia).toBe("2027-01-27");
  });
  it("dia 25 que já passou vai para o mês seguinte; virada de ano; dia que não existe", () => {
    expect(entenderFrase("aluguel dia 5", QUA)[0].dia).toBe("2027-02-05");
    expect(entenderFrase("aluguel dia 20", QUA)[0].dia).toBe(QUA);
    expect(entenderFrase("presente dia 3", "2027-12-28")[0].dia).toBe("2028-01-03");
    expect(entenderFrase("conta dia 31", "2027-02-10")[0].dia).toBe("2027-03-31");
    expect(entenderFrase("amanhã", "2027-12-31")).toEqual([]); // sem título, nada
    expect(entenderFrase("festa amanhã", "2027-12-31")[0].dia).toBe("2028-01-01");
  });
  it("com dia e sem hora vira missão; vários separadores", () => {
    const r = entenderFrase("comprar pão amanhã; ligar banco\nlevar carro na revisão sex 8h30", QUA);
    expect(r.map((x) => [x.titulo, x.tipo])).toEqual([["Comprar pão", "missao"], ["Ligar banco", "entrada"], ["Levar carro na revisão", "compromisso"]]);
  });
  it("palavras dentro de outras não viram dia ('terminar', 'sexteto', 'domingos')", () => {
    expect(entenderFrase("terminar o texto", QUA)[0]).toMatchObject({ tipo: "entrada", titulo: "Terminar o texto" });
    expect(entenderFrase("ouvir sexteto", QUA)[0].tipo).toBe("entrada");
  });
  it("resumo: 'Dentista: ter, 26 jan, 16:00'", () => {
    const [a, b] = entenderFrase("dentista ter 16h, ligar pro pai", QUA);
    expect(resumoDaFrase(a)).toBe("Dentista: ter, 26 jan, 16:00");
    expect(resumoDaFrase(b)).toBe("Ligar pro pai: Caixa de entrada");
  });
});
