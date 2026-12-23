// Etapa 7b: "Como o jogo conta" lido das constantes (critério 12) e o Corrigir
// ontem no motor (critério 5).
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {
  CORINGAS_POR_MES, OURO, OURO_DO_MARCO, OURO_DO_PREMIO, TETO_XP_DIA, XP, custoDoNivel, instanteDaCorrecao, nivel, ouroDaTemporada,
  podeCorrigir, proporcional, rodadasPremioCompleto, somarDias, statusDoDia, xpDoDia,
} from "../src/jogo";
import { regrasDoJogo } from "../src/app/regras";
import { T1, as, marcar, missao, vazio } from "./jogo/dados";

vi.mock("../src/app/sessao", () => ({ useSessao: () => ({ sync: null }) }));
const { ComoOJogoConta } = await import("../src/telas/Corrigir");

afterEach(cleanup);

const tela = (total = 12) => render(<MemoryRouter><ComoOJogoConta total={total} /></MemoryRouter>).container.textContent ?? "";

describe("Como o jogo conta", () => {
  it("mostra o XP de cada coisa e o teto, das constantes", () => {
    const t = tela();
    expect(t).toContain(`Rotina feita, completa ou mínima: +${XP.rotina} XP`);
    expect(t).toContain(`Missão concluída: +${XP.missao} XP`);
    expect(t).toContain(`A missão principal: +${XP.missaoPrincipal} XP`);
    expect(t).toContain(`+${XP.focoPor10Min} XP a cada 10 minutos`);
    expect(t).toContain(`Fase de projeto concluída: +${XP.fase} XP`);
    expect(t).toContain(`Projeto concluído: +${XP.projeto} XP`);
    expect(t).toContain(`+${XP.comboBonus * 100}% sobre o XP`);
    expect(t).toContain(`Teto: ${TETO_XP_DIA} XP por dia`);
  });

  it("mostra o ouro, a rodada, o coringa e o custo dos níveis", () => {
    const t = tela();
    expect(t).toContain(`Dia vencido: +${OURO.diaVencido} ouro`);
    expect(t).toContain(`Rodada vencida: +${OURO.rodadaVencida} ouro`);
    expect(t).toContain(`Projeto concluído: +${OURO.projetoConcluido} ouro`);
    expect(t).toContain(`+${OURO_DO_MARCO[4]} ouro no primeiro e +${OURO_DO_MARCO[8]} ouro no segundo`);
    expect(t).toContain(`+${OURO_DO_PREMIO.ouro20} ouro, +${OURO_DO_PREMIO.ouro40} ouro`);
    expect(t).toContain("vencida com 5 dias vencidos, ou 3 nas semanas leves");
    expect(t).toContain(`Coringa: ${CORINGAS_POR_MES} por mês`);
    for (let n = 1; n <= 5; n++) expect(t).toContain(`do ${n} para o ${n + 1}: ${custoDoNivel(n)} XP`);
    // a conta da tela é a mesma da função de nível
    expect(nivel(custoDoNivel(1)).nivel).toBe(2);
    expect(t).toContain("Estas regras só mudam numa nova versão do app, com a sua decisão.");
  });

  it("o passe e as fases acompanham o tamanho da temporada", () => {
    expect(tela(12)).toContain("marcos nas semanas 4, 8, 12, com 3, 6, 9 rodadas vencidas");
    expect(tela(12)).toContain("broto com 1 a 2, muda com 3 a 4 e árvore com a rodada vencida (5)");
    expect(tela(12)).toContain("semente com 0, broto com 1, muda com 2 e árvore com a rodada vencida (3)");
    const passe16 = regrasDoJogo(16).find((b) => b.id === "passe")!.itens.join(" ");
    expect(passe16).toContain(`semanas ${proporcional(4, 16)}, ${proporcional(8, 16)}, 16`);
    expect(passe16).toContain(`completa com ${rodadasPremioCompleto(16)} rodadas`);
  });
});

describe("Corrigir ontem", () => {
  const HOJE = "2027-01-12";
  const ONTEM = somarDias(HOJE, -1);

  it("marcar a rotina esquecida e concluir a principal deixa ontem vencido, com +10 ouro e o XP em ontem", () => {
    const r = vazio();
    // ontem: treino e oração marcados, Leitura esquecida, principal aberta
    marcar(r, "treino", ONTEM);
    marcar(r, "oracao", ONTEM);
    const principal = missao(r, { area: "trabalho", data_planejada: ONTEM, posicao_top3: 1, status: "aberta" });
    const ouro = () => ouroDaTemporada({ temporada: T1, registros: r, rodadasVencidas: 0, marcosLiberados: [], baus: [], resgates: [], hoje: HOJE }).ganho;
    expect(statusDoDia(r, ONTEM).vencido).toBe(false);
    const antes = { ouro: ouro(), xpOntem: xpDoDia(r, ONTEM).xp, xpHoje: xpDoDia(r, HOJE).xp };

    expect(podeCorrigir(ONTEM, HOJE, []).pode).toBe(true);
    marcar(r, "leitura", ONTEM, { hora: "20:00" });
    principal.status = "feita";
    principal.feita_em = instanteDaCorrecao(ONTEM, HOJE);

    expect(statusDoDia(r, ONTEM).vencido).toBe(true);
    expect(ouro() - antes.ouro).toBe(OURO.diaVencido);
    expect(xpDoDia(r, ONTEM).xp - antes.xpOntem).toBe(XP.rotina + XP.missaoPrincipal + 2); // + bônus do combo da manhã
    expect(xpDoDia(r, HOJE).xp).toBe(antes.xpHoje);
  });

  it("anteontem não abre, e ontem de uma rodada com o baú aberto fica travado", () => {
    expect(podeCorrigir(somarDias(HOJE, -2), HOJE, []).pode).toBe(false);
    const domingo = "2027-01-10";
    const c = podeCorrigir(ONTEM, HOJE, [{ rodada: domingo, aberto_em: as(HOJE, "08:00") }]);
    expect(c.pode).toBe(false);
    expect(c.motivo).toContain("baú desta rodada já foi aberto");
  });
});
