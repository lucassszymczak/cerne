// Etapa 7a: o passado não muda. Cada dia conta pela regra da rotina que valia
// naquele dia; correções só hoje e ontem, com o baú da rodada fechado.
import { describe, expect, it } from "vitest";
import {
  AREAS, diaLocal, fimDaTemporada, instanteDaCorrecao, ouroDaTemporada, podeCorrigir, podeMudarInicio, resultadosDaTemporada,
  rodadasVencidas, semanasLevesPermitidas, somarDias, statusDoDia, travaDaMissao, versaoDeHoje, versoesQueFaltam, xpDoDia,
  faseDaArvore, rotinaNaSemana, type Dia, type Registros, type Rotina, type VersaoRotina,
} from "../../src/jogo";
import { T1, as, marcar, missao, vazio, vencerDias } from "./dados";

let n = 0;
const novoId = () => `v${++n}`;

/** Registros com a versão inicial de cada rotina valendo desde antes da temporada. */
function comVersoes(): Registros & { versoes: VersaoRotina[] } {
  const r = vazio();
  return { ...r, versoes: r.rotinas.map((x) => versaoDeHoje(x, [], "2026-12-20", novoId)) };
}

/** O que a tela faz ao salvar uma rotina: grava o estado atual e a versão de hoje. */
function editarRotina(r: Registros & { versoes: VersaoRotina[] }, id: string, mudanca: Partial<Rotina>, hoje: Dia) {
  const i = r.rotinas.findIndex((x) => x.id === id);
  const nova = i >= 0 ? { ...r.rotinas[i], ...mudanca } : ({ id, ativa: true, conta_para_o_dia: false, ...mudanca } as Rotina);
  if (i >= 0) r.rotinas[i] = nova; else r.rotinas.push(nova);
  const v = versaoDeHoje(nova, r.versoes, hoje, novoId);
  r.versoes = [...r.versoes.filter((x) => x.id !== v.id), v];
}

/** Tudo o que o placar mostra sobre os dias antes de `hoje`. */
function placarAntesDe(r: Registros, hoje: Dia) {
  const ontem = somarDias(hoje, -1);
  const dias: Dia[] = [];
  for (let d = T1.inicio; d <= ontem; d = somarDias(d, 1)) dias.push(d);
  const porDia = dias.map((d) => { const x = xpDoDia(r, d); return { d, vencido: statusDoDia(r, d).vencido, xp: x.xp, porArea: x.porArea }; });
  const resultados = resultadosDaTemporada(T1, r, ontem);
  const vencidas = rodadasVencidas(resultados);
  const ouro = ouroDaTemporada({ temporada: T1, registros: r, rodadasVencidas: vencidas, marcosLiberados: [], baus: [], resgates: [], hoje: ontem });
  return {
    porDia, vencidas, ouro: ouro.saldo,
    xpTotal: porDia.reduce((s, x) => s + x.xp, 0),
    xpArea: Object.fromEntries(AREAS.map((a) => [a, porDia.reduce((s, x) => s + x.porArea[a], 0)])),
    fases: resultados.filter((x) => x.status !== "futura").map((x) => faseDaArvore(x)),
  };
}

/** Três semanas de jogo, com rotinas da noite (combo) e Leitura na quantidade mínima em alguns dias. */
function historico() {
  const r = comVersoes();
  vencerDias(r, "2027-01-03", 6);
  vencerDias(r, "2027-01-10", 5);
  vencerDias(r, "2027-01-17", 3);
  for (const d of ["2027-01-04", "2027-01-11", "2027-01-18"]) { marcar(r, "conversa", d, { hora: "21:00" }); marcar(r, "brincar", d, { hora: "21:10" }); }
  marcar(r, "leitura", "2027-01-19", { quantidade: 3 });   // mínima pela regra antiga (2)
  missao(r, { area: "trabalho", data_planejada: "2027-01-19", posicao_top3: 1, status: "feita", feita_em: as("2027-01-19", "10:00") });
  for (const id of ["treino", "oracao"]) marcar(r, id, "2027-01-19");
  return r;
}
const HOJE = "2027-01-21";

describe("versões das rotinas: o passado não muda", () => {
  it("1. desativar uma rotina com histórico não muda XP, áreas, dias vencidos, rodadas, ouro nem árvores", () => {
    const r = historico();
    const antes = placarAntesDe(r, HOJE);
    editarRotina(r, "leitura", { ativa: false }, HOJE);
    editarRotina(r, "conversa", { ativa: false }, HOJE);
    expect(placarAntesDe(r, HOJE)).toEqual(antes);
    expect(antes.xpArea.conhecimento).toBeGreaterThan(0);
    // hoje a Leitura já não conta
    expect(statusDoDia(r, HOJE).rotinaMinima.total).toBe(2);
  });

  it("2. trocar a rotina mínima hoje: os dias anteriores mantêm o resultado, e hoje usa a regra nova", () => {
    const r = historico();
    const antes = placarAntesDe(r, HOJE);
    editarRotina(r, "oracao", { conta_para_o_dia: false }, HOJE);
    editarRotina(r, "conversa", { conta_para_o_dia: true }, HOJE);
    expect(placarAntesDe(r, HOJE)).toEqual(antes);
    for (const id of ["treino", "oracao", "leitura"]) marcar(r, id, HOJE);
    expect(statusDoDia(r, HOJE).vencido).toBe(false);   // a oração saiu da lista
    marcar(r, "conversa", HOJE);
    expect(statusDoDia(r, HOJE).vencido).toBe(true);
  });

  it("3. criar hoje uma rotina que conta para o dia não muda os dias anteriores", () => {
    const r = historico();
    const antes = placarAntesDe(r, HOJE);
    editarRotina(r, "agua", { area: "corpo", conta_para_o_dia: true }, HOJE);
    expect(placarAntesDe(r, HOJE)).toEqual(antes);
    expect(statusDoDia(r, HOJE).rotinaMinima.total).toBe(4);
    expect(statusDoDia(r, "2027-01-20").rotinaMinima.total).toBe(3);
  });

  it("4. mudar a quantidade mínima da Leitura muda só de hoje em diante", () => {
    const r = historico();
    const antes = placarAntesDe(r, HOJE);
    expect(statusDoDia(r, "2027-01-19").vencido).toBe(true);
    editarRotina(r, "leitura", { quantidade_minima: 5 }, HOJE);
    expect(placarAntesDe(r, HOJE)).toEqual(antes);
    expect(statusDoDia(r, "2027-01-19").vencido).toBe(true);
    // a semana conta cada dia pela quantidade daquele dia
    expect(rotinaNaSemana(r, r.rotinas.find((x) => x.id === "leitura")!, "2027-01-17").feitos).toBe(3);   // 19/01 (3 páginas) conta pela mínima antiga, 2
    marcar(r, "leitura", HOJE, { quantidade: 3 });
    expect(statusDoDia(r, HOJE).rotinaMinima.feitas).toBe(0);
  });

  it("5. tirar uma rotina de um combo não muda o bônus de combo dos dias anteriores", () => {
    const r = historico();
    const combo = (d: Dia) => xpDoDia(r, d).eventos.filter((e) => e.origem === "combo").length;
    const antes = ["2027-01-04", "2027-01-11", "2027-01-18"].map(combo);
    expect(antes.every((x) => x > 0)).toBe(true);
    editarRotina(r, "brincar", { combo_id: null, ordem_no_combo: null }, HOJE);
    expect(["2027-01-04", "2027-01-11", "2027-01-18"].map(combo)).toEqual(antes);
  });

  it("editar duas vezes no mesmo dia reaproveita a versão de hoje", () => {
    const r = historico();
    editarRotina(r, "leitura", { quantidade_minima: 4 }, HOJE);
    editarRotina(r, "leitura", { quantidade_minima: 6 }, HOJE);
    const deHoje = r.versoes.filter((v) => v.rotina_id === "leitura" && v.vale_de === HOJE);
    expect(deHoje).toHaveLength(1);
    expect(deHoje[0].quantidade_minima).toBe(6);
  });
});

describe("prazo de correção", () => {
  const bau = (rodada: Dia, aberto = false) => ({ rodada, aberto_em: aberto ? as(rodada, "09:00") : null });

  it("6. hoje e ontem sim; anteontem não; ontem com o baú da rodada já aberto, não", () => {
    expect(podeCorrigir(HOJE, HOJE, []).pode).toBe(true);
    expect(podeCorrigir("2027-01-20", HOJE, []).pode).toBe(true);
    expect(podeCorrigir("2027-01-19", HOJE, [])).toEqual({ pode: false, motivo: "Este dia já fechou. Dá para corrigir só hoje e ontem." });
    // domingo 24: ontem (sábado 23) é da rodada de 17/01, cujo baú já abriu
    expect(podeCorrigir("2027-01-23", "2027-01-24", [bau("2027-01-17", true)]))
      .toEqual({ pode: false, motivo: "O baú desta rodada já foi aberto, então os dias dela não mudam mais." });
    expect(podeCorrigir("2027-01-23", "2027-01-24", [bau("2027-01-17")]).pode).toBe(true);
    expect(podeCorrigir("2027-01-22", HOJE, []).pode).toBe(false);   // amanhã também não
  });

  it("7. a principal de ontem concluída hoje pelo prazo deixa ontem vencido e o XP entra em ontem, dentro do teto", () => {
    const r = historico();
    const ontem = "2027-01-20";
    for (const id of ["treino", "oracao"]) marcar(r, id, ontem);
    // ontem já tinha 36 XP de foco: a principal (+5) só cabe até o teto de 40
    r.blocos.push({ area: "trabalho", inicio: as(ontem, "08:00"), termino_previsto: as(ontem, "14:00"), concluido: true, minutos_validos: 330, atualizado_em: as(ontem, "14:00") });
    const m = missao(r, { area: "trabalho", data_planejada: ontem, posicao_top3: 1 });
    expect(statusDoDia(r, ontem).vencido).toBe(false);
    const xpAntes = xpDoDia(r, ontem).xp;
    const hojeXp = xpDoDia(r, HOJE).xp;
    m.status = "feita";
    m.feita_em = instanteDaCorrecao(ontem, HOJE, new Date(as(HOJE, "08:30")));
    expect(diaLocal(m.feita_em)).toBe(ontem);
    expect(statusDoDia(r, ontem).vencido).toBe(true);
    expect(xpDoDia(r, ontem).xp).toBe(Math.min(40, xpAntes + 5));
    expect(xpDoDia(r, ontem).xp).toBe(40);
    expect(xpDoDia(r, HOJE).xp).toBe(hojeXp);
  });

  it("8. missão feita há mais de um dia não pode ser apagada nem reaberta", () => {
    const antiga = travaDaMissao({ status: "feita", feita_em: as("2027-01-18", "10:00") }, HOJE, []);
    expect(antiga).toMatchObject({ travada: true, podeApagar: false, podeReabrir: false, feitaNoDia: "2027-01-18" });
    expect(travaDaMissao({ status: "feita", feita_em: as("2027-01-20", "10:00") }, HOJE, [])).toMatchObject({ travada: false, podeApagar: false, podeReabrir: true });
    expect(travaDaMissao({ status: "aberta" }, HOJE, [])).toMatchObject({ travada: false, podeApagar: true });
  });
});

describe("temporada", () => {
  it("9. o fim é sempre o início + 83 dias, e uma semana leve que já começou não muda", () => {
    expect(fimDaTemporada("2027-01-10")).toBe("2027-04-03");
    expect(fimDaTemporada("2027-01-03")).toBe("2027-03-27");
    for (const inicio of ["2027-01-10", "2027-05-02", "2027-12-26"]) {
      const fim = fimDaTemporada(inicio);
      expect(new Date(`${fim}T12:00:00Z`).getUTCDay()).toBe(6);
    }
    const t = { numero: 1, inicio: "2027-01-10", fim: "2027-04-03", semanas_leves: [4, 8] };
    // na rodada 5 (07/02): a 4 já passou e fica; a 8 ainda pode sair; a 3 não volta
    expect(semanasLevesPermitidas(t, [3, 9], "2027-02-08")).toEqual([4, 9]);
    expect(podeMudarInicio(t, "2027-01-17", "2027-02-08").pode).toBe(false);
    expect(podeMudarInicio(t, "2027-01-17", "2026-12-22").pode).toBe(true);
    expect(podeMudarInicio(t, "2027-01-18", "2026-12-22").pode).toBe(false);   // segunda-feira
    expect(podeMudarInicio(t, "2026-12-20", "2026-12-22").pode).toBe(false);   // já passou
  });
});

describe("backup antigo", () => {
  it("10. importar um backup sem rotinas_versoes cria as versões iniciais e o placar fica igual", () => {
    const r = historico();
    const semVersoes: Registros = { ...r, versoes: undefined };
    const antes = placarAntesDe(semVersoes, HOJE);
    const rotinas = r.rotinas.map((x) => ({ ...x, criado_em: "2027-01-05T10:00:00-03:00" }));
    const criadas = versoesQueFaltam(rotinas, [], r.registros, novoId, HOJE);
    expect(criadas).toHaveLength(rotinas.length);
    // vale do primeiro registro, quando é mais antigo que a criação
    expect(criadas.find((v) => v.rotina_id === "treino")!.vale_de).toBe("2027-01-03");
    expect(criadas.find((v) => v.rotina_id === "conversa")!.vale_de).toBe("2027-01-04");
    const depois = placarAntesDe({ ...r, versoes: criadas }, HOJE);
    expect(depois).toEqual(antes);
    // não duplica quem já tem versão
    expect(versoesQueFaltam(rotinas, criadas, r.registros, novoId, HOJE)).toHaveLength(0);
  });
});

// Temporada de tamanho livre (decisão do Lucas, 22/12): início e fim escolhidos,
// estações, marcos e prêmio proporcionais. Em 12 rodadas, tudo igual ao de antes.
import {
  estacaoDaRodada as est, estacaoMudaNaRodada as muda, levesPadrao, marcosDoPasse as passe, podeMudarFim,
  resultadosDaTemporada as resultados, rodadasDaTemporada, rodadasPremioCompleto, versaoDoPremio as versao,
} from "../../src/jogo";

describe("temporada de tamanho livre", () => {
  const MARCOS12 = [
    { semana: 4 as const, rodadas_necessarias: 3 }, { semana: 8 as const, rodadas_necessarias: 6 }, { semana: 12 as const, rodadas_necessarias: 9 },
  ];
  it("12 rodadas: estações, marcos e prêmio iguais às regras de antes", () => {
    expect(rodadasDaTemporada({ inicio: "2027-01-10", fim: "2027-04-03" })).toBe(12);
    expect(Array.from({ length: 12 }, (_, i) => est(i + 1, 12)).join()).toBe(Array.from({ length: 12 }, (_, i) => est(i + 1)).join());
    expect([...Array(12).keys()].map((i) => i + 1).filter((r) => muda(r, 12))).toEqual([4, 7, 10]);
    expect(passe(MARCOS12, 0, 12).map((m) => [m.semanaReal, m.rodadas_necessarias])).toEqual([[4, 3], [8, 6], [12, 9]]);
    expect(rodadasPremioCompleto(12)).toBe(9);
    expect(levesPadrao(12)).toEqual([4, 8]);
  });
  it("16 rodadas: 4 estações de 4, marcos 5, 11 e 16, prêmio com 12", () => {
    const t = { numero: 1, inicio: "2027-01-10", fim: "2027-05-01", semanas_leves: [] };
    expect(rodadasDaTemporada(t)).toBe(16);
    expect(resultados(t, { missoes: [], rotinas: [], registros: [], combos: [], projetos: [], fases: [], blocos: [], paginas: [], coringas: [] } as never, "2027-01-10")).toHaveLength(16);
    expect([...Array(16).keys()].map((i) => i + 1).filter((r) => muda(r, 16))).toEqual([5, 9, 13]);
    expect(passe(MARCOS12, 0, 16).map((m) => [m.semanaReal, m.rodadas_necessarias])).toEqual([[5, 4], [11, 8], [16, 12]]);
    expect(versao(11, 16)).toBe("minima");
    expect(versao(12, 16)).toBe("completa");
  });
  it("6 rodadas: estações dividem 6 em 4 partes; marcos 2, 4 e 6", () => {
    expect(Array.from({ length: 6 }, (_, i) => est(i + 1, 6))).toEqual(["verao", "verao", "outono", "inverno", "inverno", "primavera"]);
    expect(passe(MARCOS12, 0, 6).map((m) => m.semanaReal)).toEqual([2, 4, 6]);
  });
  it("o fim é um sábado, de 4 a 26 rodadas, e trava quando a temporada começa", () => {
    const t = { inicio: "2027-01-10", fim: "2027-04-03" };
    expect(podeMudarFim(t, t.inicio, "2027-05-01", "2026-12-22").pode).toBe(true);
    expect(podeMudarFim(t, t.inicio, "2027-04-30", "2026-12-22").pode).toBe(false);
    expect(podeMudarFim(t, t.inicio, "2027-01-30", "2026-12-22").pode).toBe(false); // 3 rodadas
    expect(podeMudarFim(t, t.inicio, "2027-05-01", "2027-01-10").pode).toBe(false);
    expect(podeMudarFim(t, t.inicio, t.fim, "2027-02-01").pode).toBe(true); // sem mudança
  });
});
