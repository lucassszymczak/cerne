// Etapa 7c: editar onde se vê. Fases de 2 a 6, fase concluída fica como está,
// área trava depois da primeira fase concluída, reativar respeita as 3 vagas,
// reabrir só no prazo; busca e lista de Feitas no aparelho.
import { describe, expect, it } from "vitest";
import {
  FRASES_TRAVA, areaTravada, moverFase, podeAdicionarFase, podeReabrirProjeto, podeReativar, podeTirarFase, renumerar,
  type Projeto,
} from "../src/jogo";
import { buscarMissoes, feitasRecentes } from "../src/telas/Missoes";

const f = (id: string, ordem: number, concluida = false) => ({ id, ordem, concluida_em: concluida ? "2027-01-10T10:00:00-03:00" : null });
const proj = (status: Projeto["status"], extra: Partial<Projeto> = {}): Projeto => ({ id: Math.random().toString(), status, ...extra });

describe("fases do projeto", () => {
  it("de 2 a 6: adiciona até 6 e tira só com mais de 2", () => {
    const seis = [1, 2, 3, 4, 5, 6].map((n) => f(`f${n}`, n));
    expect(podeAdicionarFase(seis)).toBe(false);
    expect(podeAdicionarFase(seis.slice(0, 5))).toBe(true);
    expect(podeTirarFase([f("a", 1), f("b", 2)], "a")).toBe(false);
    expect(podeTirarFase([f("a", 1), f("b", 2), f("c", 3)], "a")).toBe(true);
  });

  it("fase concluída não sai nem muda de ordem", () => {
    const fases = [f("a", 1, true), f("b", 2), f("c", 3), f("d", 4)];
    expect(podeTirarFase(fases, "a")).toBe(false);
    expect(moverFase(fases, "a", 1)).toBeNull();
    expect(moverFase(fases, "b", -1)).toBeNull(); // a vizinha de cima está concluída
    expect(moverFase(fases, "b", 1)).toEqual([{ id: "b", ordem: 3 }, { id: "c", ordem: 2 }]);
    expect(moverFase(fases, "d", 1)).toBeNull();
  });

  it("depois de tirar uma fase, as ordens voltam a ser 1 a n", () => {
    expect(renumerar([f("a", 1, true), f("c", 3), f("d", 4)])).toEqual([{ id: "c", ordem: 2 }, { id: "d", ordem: 3 }]);
    expect(renumerar([f("a", 1), f("b", 2)])).toEqual([]);
  });

  it("a área trava depois da primeira fase concluída, com a frase", () => {
    expect(areaTravada([f("a", 1), f("b", 2)]).pode).toBe(true);
    const t = areaTravada([f("a", 1, true), f("b", 2)]);
    expect(t.pode).toBe(false);
    expect(t.motivo).toBe(FRASES_TRAVA.areaDoProjeto);
  });
});

describe("reativar e reabrir", () => {
  it("reativar respeita as 3 vagas", () => {
    const arq = proj("arquivado");
    expect(podeReativar(arq, [arq, proj("ativo"), proj("ativo")]).pode).toBe(true);
    const cheio = podeReativar(arq, [arq, proj("ativo"), proj("ativo"), proj("ativo")]);
    expect(cheio.pode).toBe(false);
    expect(cheio.motivo).toBe(FRASES_TRAVA.semVaga);
  });

  it("concluído reabre só hoje e ontem, com o baú fechado e com vaga", () => {
    const HOJE = "2027-01-12";
    const ontem = proj("concluido", { concluido_em: "2027-01-11T18:00:00-03:00" });
    const antigo = proj("concluido", { concluido_em: "2027-01-09T18:00:00-03:00" });
    expect(podeReabrirProjeto(ontem, [ontem], HOJE, []).pode).toBe(true);
    expect(podeReabrirProjeto(antigo, [antigo], HOJE, []).motivo).toBe(FRASES_TRAVA.foraDoPrazo);
    expect(podeReabrirProjeto(ontem, [ontem], HOJE, [{ rodada: "2027-01-10", aberto_em: "2027-01-12T08:00:00-03:00" }]).pode).toBe(false);
    expect(podeReabrirProjeto(ontem, [ontem, proj("ativo"), proj("ativo"), proj("ativo")], HOJE, []).motivo).toBe(FRASES_TRAVA.semVaga);
  });
});

describe("missões: buscar e feitas", () => {
  const ms = [
    { titulo: "Reunião com o diretor", status: "aberta", feita_em: null },
    { titulo: "Relatório anual", status: "feita", feita_em: "2027-01-11T10:00:00-03:00" },
    { titulo: "Pagar a reuniao do condomínio", status: "arquivada", feita_em: null },
    { titulo: "Ligar para o contador", status: "feita", feita_em: "2026-12-01T10:00:00-03:00" },
    { titulo: "Treino longo", status: "feita", feita_em: "2027-01-12T07:00:00-03:00" },
  ];

  it("a busca filtra pelo título, sem acento e sem diferença de maiúsculas, em todas as listas", () => {
    expect(buscarMissoes(ms, "REUNIÃO").map((m) => m.titulo)).toEqual(["Reunião com o diretor", "Pagar a reuniao do condomínio"]);
    expect(buscarMissoes(ms, "  ")).toEqual([]);
  });

  it("Feitas mostra os últimos 30 dias, das mais recentes para as mais antigas, e Ver mais", () => {
    const um = feitasRecentes(ms, "2027-01-12", 30);
    expect(um.lista.map((m) => m.titulo)).toEqual(["Treino longo", "Relatório anual"]);
    expect(um.temMais).toBe(true);
    const dois = feitasRecentes(ms, "2027-01-12", 60);
    expect(dois.lista).toHaveLength(3);
    expect(dois.temMais).toBe(false);
  });
});
