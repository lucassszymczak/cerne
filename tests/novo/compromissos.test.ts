// Novo Cerne, testes 4 e 6: regras do editor e da grade.
import { describe, expect, it } from "vitest";
import { avisoDeConflito, dividirLargura, duracaoDe, erroDoCompromisso, fraseDoAviso, horaArrastada, horasDaGrade,
  mudarComeco, mudarDuracao, mudarFim, proximoHorarioLivre, rotuloDuracao, type FormCompromisso } from "../../src/jogo";

const base: FormCompromisso = { titulo: "Dentista", dia: "2027-01-22", comeco: "16:20", fim: "17:50", duracao: 90 };

describe("editor", () => {
  it("mudar o começo mantém a duração; a duração ajusta o fim; o fim recalcula a duração", () => {
    expect(mudarComeco(base, "09:00")).toMatchObject({ comeco: "09:00", fim: "10:30", duracao: 90 });
    expect(mudarDuracao(base, 30)).toMatchObject({ fim: "16:50", duracao: 30 });
    expect(mudarFim(base, "18:05")).toMatchObject({ fim: "18:05", duracao: 105 });
  });
  it("fim antes do começo não salva; os erros na ordem", () => {
    expect(erroDoCompromisso(mudarFim(base, "16:00"))).toBe("O fim precisa ser depois do começo.");
    expect(erroDoCompromisso({ ...base, titulo: " " })).toBe("Diga o que é o compromisso.");
    expect(erroDoCompromisso({ ...base, dia: "" })).toBe("Escolha o dia.");
    expect(erroDoCompromisso({ ...base, comeco: "" })).toBe("Escolha a hora em que começa.");
    expect(erroDoCompromisso(base)).toBeNull();
  });
  it("missão antiga sem duração aparece com 30 min", () => {
    expect(duracaoDe({})).toBe(30);
    expect(duracaoDe({ duracao_min: null })).toBe(30);
    expect(duracaoDe({ duracao_min: 90 })).toBe(90);
  });
  it("conflito só avisa; frase do aviso; rótulos", () => {
    const itens = [{ id: "a", titulo: "Reunião da equipe", ini: 540, fim: 600 }];
    expect(avisoDeConflito(itens, 570, 630)).toBe("Você já tem Reunião da equipe às 09:00.");
    expect(avisoDeConflito(itens, 600, 660)).toBeNull();
    expect(avisoDeConflito(itens, 570, 630, "a")).toBeNull();
    expect(fraseDoAviso("16:20", 30)).toBe("O Cerne avisa às 15:50.");
    expect(fraseDoAviso("00:10", 30)).toBe("O Cerne avisa às 23:40.");
    expect(fraseDoAviso("16:20", null)).toBeNull();
    expect([30, 60, 90, 120].map(rotuloDuracao)).toEqual(["30 min", "1 h", "1h30", "2 h"]);
  });
});

describe("grade", () => {
  it("compromissos sobrepostos dividem a largura", () => {
    const r = dividirLargura([
      { id: "a", titulo: "A", ini: 540, fim: 600 }, { id: "b", titulo: "B", ini: 570, fim: 630 },
      { id: "c", titulo: "C", ini: 600, fim: 660 }, { id: "d", titulo: "D", ini: 720, fim: 780 },
    ]);
    const m = Object.fromEntries(r.map((x) => [x.id, [x.col, x.cols]]));
    expect(m).toEqual({ a: [0, 2], b: [1, 2], c: [0, 2], d: [0, 1] });
  });
  it("das 6h às 22h, abrindo para compromissos fora disso", () => {
    expect(horasDaGrade([])).toEqual([6, 22]);
    expect(horasDaGrade([{ id: "a", titulo: "A", ini: 5 * 60 + 30, fim: 6 * 60 + 30 }, { id: "b", titulo: "B", ini: 22 * 60, fim: 23 * 60 + 15 }])).toEqual([5, 24]);
  });
  it("próximo horário livre: depois de agora hoje, das 8h em outro dia, pulando o ocupado", () => {
    const itens = [{ id: "a", titulo: "A", ini: 600, fim: 690 }];
    expect(proximoHorarioLivre(itens, "2027-01-20", "2027-01-20", 9 * 60 + 10)).toBe("11:30");
    expect(proximoHorarioLivre([], "2027-01-21", "2027-01-20", 15 * 60)).toBe("08:00");
    expect(proximoHorarioLivre(itens, "2027-01-21", "2027-01-20", 0, 30)).toBe("08:00");
  });
  it("arrastar: de 15 em 15 min, sem sair do dia", () => {
    expect(horaArrastada(540, 22, 60)).toBe(555);
    expect(horaArrastada(540, 25, 60)).toBe(570);
    expect(horaArrastada(540, -7, 60)).toBe(540);
    expect(horaArrastada(23 * 60, 120, 60)).toBe(23 * 60);
  });
});
