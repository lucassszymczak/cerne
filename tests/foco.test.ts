import { describe, expect, it } from "vitest";
import { anguloDoTempo, blocoEmAberto, encaixar, minutosFocados, relogio, restanteMs, xpDoFoco } from "../src/jogo";
import { idDe } from "../src/app/ids";

const bloco = { inicio: "2027-01-20T12:00:00Z", termino_previsto: "2027-01-20T13:30:00Z", duracao: 90, concluido: false, minutos_validos: null };

describe("bloco de foco", () => {
  it("o tempo sai do término gravado: recarregar não perde tempo", () => {
    expect(restanteMs(bloco, new Date("2027-01-20T12:52:14Z"))).toBe(37 * 60_000 + 46_000);
    expect(relogio(restanteMs(bloco, new Date("2027-01-20T12:52:14Z")))).toBe("37:46");
    expect(restanteMs(bloco, new Date("2027-01-20T14:00:00Z"))).toBe(0);
  });
  it("pausado: vale o que faltava na pausa", () => {
    expect(restanteMs(bloco, new Date("2027-01-20T14:00:00Z"), 600_000)).toBe(600_000);
  });
  it("encerrado antes: conta os minutos inteiros, e o XP de 10 em 10", () => {
    const m = minutosFocados(90, 90 * 60_000 - 34 * 60_000 - 30_000);
    expect(m).toBe(34);
    expect(xpDoFoco(m)).toBe(3);
    expect(minutosFocados(45, 0)).toBe(45);
    expect(xpDoFoco(minutosFocados(45, 0))).toBe(4);
    expect(minutosFocados(90, 0)).toBe(90);
  });
  it("timer de cozinha: 4 graus por minuto e encaixe em 45 ou 90", () => {
    expect(anguloDoTempo(45)).toBe(180);
    expect(encaixar(30)).toBe(45);
    expect(encaixar(70)).toBe(90);
  });
  it("bloco em aberto até ter resultado", () => {
    expect(blocoEmAberto(bloco)).toBe(true);
    expect(blocoEmAberto({ ...bloco, minutos_validos: 90, concluido: true })).toBe(false);
  });
});

describe("id fixo", () => {
  it("mesma chave, mesmo id; usuário ou chave diferente, outro id", () => {
    const a = idDe("u1", "registro", "r1", "2027-01-20");
    expect(a).toBe(idDe("u1", "registro", "r1", "2027-01-20"));
    expect(a).not.toBe(idDe("u2", "registro", "r1", "2027-01-20"));
    expect(a).not.toBe(idDe("u1", "registro", "r1", "2027-01-21"));
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
