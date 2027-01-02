// Critério 4: um teste para cada regra do jogo (preset Equilibrado, CLAUDE.md).
// Os dados estão descritos em docs/regras-dados-teste.md.
import { describe, expect, it } from "vitest";
import {
  bauPodeAbrir, bonusDoCombo, coringasDisponiveis, cupomDisponivel, custoDoNivel, diaDaTemporada, diaLocal,
  diaVencido, domingoDe, especieDaRodada, estacaoDaRodada, estacaoMudaNaRodada, emPreTemporada, faseDaArvore,
  marcosDoPasse, missaoPrincipal, nivel, ouroDaTemporada, podeDesfazer, podeResgatar, podeUsarCoringa,
  precoComCupom, proximoMarco, resultadoDaRodada, resultadosDaTemporada, rodadaDoDia, rodadasVencidas,
  rotinaNaSemana, sorteioDoBau, statusDoDia, top3, validadeDoCupom, versaoDoPremio, xpDaEscrita, xpDoDia,
  xpDoFoco, PREMIOS, type Marco,
} from "../../src/jogo";
import { as, marcar, missao, T1, USUARIO, vazio, vencer, vencerDias } from "./dados";

const SEG = "2027-01-04"; // segunda da rodada 1
const MARCOS: Marco[] = [
  { semana: 4, rodadas_necessarias: 3 },
  { semana: 8, rodadas_necessarias: 6 },
  { semana: 12, rodadas_necessarias: 9 },
];

describe("Dia vencido", () => {
  it("vence com a missão principal concluída e toda a rotina mínima feita", () => {
    const r = vazio();
    vencer(r, SEG);
    expect(statusDoDia(r, SEG)).toMatchObject({ principal: true, rotinaMinima: { feitas: 3, total: 3 }, vencido: true });
  });

  it("a versão mínima também conta", () => {
    const r = vazio();
    for (const id of ["treino", "oracao", "leitura"]) marcar(r, id, SEG, { versao: "minima" });
    missao(r, { area: "trabalho", data_planejada: SEG, posicao_top3: 1, status: "feita", feita_em: as(SEG) });
    expect(diaVencido(r, SEG)).toBe(true);
  });

  it("vence com quaisquer 3 itens da lista, mesmo sem a missão principal (01/01/2027)", () => {
    const r = vazio();
    marcar(r, "treino", SEG); marcar(r, "oracao", SEG);
    // a missão 2 do Top 3 não está na lista
    missao(r, { area: "trabalho", data_planejada: SEG, posicao_top3: 2, status: "feita", feita_em: as(SEG) });
    expect(statusDoDia(r, SEG)).toMatchObject({ principal: false, vencido: false, lista: { feitos: 2, precisa: 3, faltam: 1, total: 4 } });
    marcar(r, "leitura", SEG);
    expect(statusDoDia(r, SEG)).toMatchObject({ principal: false, vencido: true, lista: { feitos: 3, faltam: 0 } });
  });

  it("uma lista maior continua pedindo 3; uma lista menor pede todos", () => {
    const r = vazio();
    for (const x of r.rotinas) x.conta_para_o_dia = true;
    marcar(r, "conversa", SEG); marcar(r, "treino", SEG); marcar(r, "oracao", SEG);
    expect(statusDoDia(r, SEG).lista.precisa).toBe(3);
    expect(diaVencido(r, SEG)).toBe(true);
    const p = vazio();
    for (const x of p.rotinas) x.conta_para_o_dia = x.id === "treino";
    marcar(p, "treino", SEG);
    expect(statusDoDia(p, SEG)).toMatchObject({ vencido: false, lista: { precisa: 2, faltam: 1 } });
  });

  it("o passado não muda: antes de 02/01/2027 vale a regra antiga", () => {
    const r = vazio();
    for (const id of ["treino", "oracao", "leitura"]) { marcar(r, id, "2027-01-01"); marcar(r, id, "2027-01-02"); }
    expect(diaVencido(r, "2027-01-01")).toBe(false);
    expect(diaVencido(r, "2027-01-02")).toBe(true);
  });

  it("com a principal, bastam 2 rotinas da lista", () => {
    const r = vazio();
    vencer(r, SEG);
    r.registros = r.registros.filter((x) => x.rotina_id !== "oracao");
    expect(statusDoDia(r, SEG)).toMatchObject({ rotinaMinima: { feitas: 2, total: 3 }, vencido: true });
  });

  it("Leitura abaixo da mínima (1 página) não conta; 2 páginas contam", () => {
    const r = vazio();
    vencer(r, SEG);
    r.registros = r.registros.filter((x) => x.rotina_id !== "oracao");
    marcar(r, "leitura", SEG, { versao: "minima", quantidade: 1 });
    expect(diaVencido(r, SEG)).toBe(false);
    marcar(r, "leitura", SEG, { versao: "minima", quantidade: 2 });
    expect(diaVencido(r, SEG)).toBe(true);
  });

  it("rotinas que não contam para o dia (combo da noite) não são exigidas", () => {
    const r = vazio();
    vencer(r, SEG);
    expect(r.registros.some((x) => x.rotina_id === "conversa")).toBe(false);
    expect(diaVencido(r, SEG)).toBe(true);
  });

  it("com coringa, um dia não vencido passa a vencido", () => {
    const r = vazio();
    expect(diaVencido(r, SEG)).toBe(false);
    r.coringas.push({ data_coberta: SEG });
    expect(statusDoDia(r, SEG)).toMatchObject({ coringa: true, vencidoPorMerito: false, vencido: true });
  });
});

describe("Top 3", () => {
  it("a posição 1 é a missão principal; 2 e 3 são opcionais", () => {
    const r = vazio();
    const p2 = missao(r, { area: "lazer", data_planejada: SEG, posicao_top3: 2 });
    const p1 = missao(r, { area: "trabalho", data_planejada: SEG, posicao_top3: 1 });
    const outroDia = missao(r, { area: "pai", data_planejada: "2027-01-05", posicao_top3: 1 });
    expect(top3(r.missoes, SEG)).toEqual([p1, p2, null]);
    expect(missaoPrincipal(r.missoes, SEG)).toBe(p1);
    expect(missaoPrincipal(r.missoes, "2027-01-05")).toBe(outroDia);
  });
});

describe("XP", () => {
  it("rotina +1, missão +3, principal +5 no lugar de +3", () => {
    const r = vazio();
    marcar(r, "treino", SEG);
    missao(r, { area: "trabalho", data_planejada: SEG, posicao_top3: 2, status: "feita", feita_em: as(SEG) });
    missao(r, { area: "financas", data_planejada: SEG, posicao_top3: 1, status: "feita", feita_em: as(SEG) });
    const d = xpDoDia(r, SEG);
    expect(d.xp).toBe(1 + 3 + 5);
    expect(d.porArea).toMatchObject({ corpo: 1, trabalho: 3, financas: 5 });
  });

  it("combo completo: +50% sobre o XP das rotinas do combo, arredondado para cima", () => {
    expect(bonusDoCombo(3)).toBe(2); // 1,5 → 2
    expect(bonusDoCombo(2)).toBe(1);
    const r = vazio();
    for (const id of ["treino", "oracao", "leitura"]) marcar(r, id, SEG);
    expect(xpDoDia(r, SEG).xp).toBe(3 + 2);
    // combo incompleto não dá bônus
    const r2 = vazio();
    marcar(r2, "treino", SEG);
    marcar(r2, "oracao", SEG);
    expect(xpDoDia(r2, SEG).xp).toBe(2);
    // combo da noite (2 rotinas): +1
    const r3 = vazio();
    marcar(r3, "conversa", SEG, { hora: "20:00" });
    marcar(r3, "brincar", SEG, { hora: "20:30" });
    expect(xpDoDia(r3, SEG).xp).toBe(2 + 1);
  });

  it("o bônus do combo vai, 1 a 1, para as áreas na ordem do combo", () => {
    const r = vazio();
    for (const id of ["treino", "oracao", "leitura"]) marcar(r, id, SEG);
    expect(xpDoDia(r, SEG).porArea).toMatchObject({ corpo: 2, fe: 2, conhecimento: 1 });
  });

  it("foco: +1 a cada 10 minutos concluídos", () => {
    expect([xpDoFoco(90), xpDoFoco(45), xpDoFoco(34), xpDoFoco(9)]).toEqual([9, 4, 3, 0]);
    const r = vazio();
    r.blocos.push({ area: "trabalho", inicio: as(SEG, "08:00"), termino_previsto: as(SEG, "09:30"), concluido: true, minutos_validos: 90, atualizado_em: as(SEG, "09:30") });
    // bloco encerrado antes do fim: 34 minutos válidos
    r.blocos.push({ area: "conhecimento", inicio: as(SEG, "14:00"), termino_previsto: as(SEG, "14:45"), concluido: false, minutos_validos: 34, atualizado_em: as(SEG, "14:34") });
    expect(xpDoDia(r, SEG).porArea).toMatchObject({ trabalho: 9, conhecimento: 3 });
  });

  it("escrita: +1 a cada 100 palavras, na área escolhida ao fechar a página", () => {
    expect([xpDaEscrita(99), xpDaEscrita(100), xpDaEscrita(350)]).toEqual([0, 1, 3]);
    const r = vazio();
    r.paginas.push({ data: SEG, palavras: 350, area_xp: "lazer", atualizado_em: as(SEG, "22:00") });
    r.paginas.push({ data: "2027-01-05", palavras: 900, area_xp: null, atualizado_em: as("2027-01-05", "22:00") });
    expect(xpDoDia(r, SEG).porArea.lazer).toBe(3);
    expect(xpDoDia(r, "2027-01-05").xp).toBe(0); // sem área escolhida, ainda não conta
  });

  it("fase de projeto +10 e projeto concluído +25, na área do projeto", () => {
    const r = vazio();
    r.projetos.push({ id: "p", area: "financas", status: "concluido", concluido_em: as(SEG, "18:00") });
    r.fases.push({ projeto_id: "p", concluida_em: as(SEG, "17:00") });
    expect(xpDoDia(r, SEG).porArea.financas).toBe(35);
  });

  it("missão de projeto herda a área do projeto", () => {
    const r = vazio();
    r.projetos.push({ id: "p", area: "pai", status: "ativo" });
    missao(r, { area: null, projeto_id: "p", status: "feita", feita_em: as(SEG) });
    expect(xpDoDia(r, SEG).porArea.pai).toBe(3);
  });

  it("teto de 40 XP por dia: o excedente não conta, na ordem em que foi ganho", () => {
    const r = vazio();
    r.projetos.push({ id: "p", area: "trabalho", status: "concluido", concluido_em: as(SEG, "09:00") }); // 25
    r.blocos.push({ area: "conhecimento", inicio: as(SEG, "10:00"), termino_previsto: as(SEG, "11:30"), concluido: true, minutos_validos: 90, atualizado_em: as(SEG, "11:30") }); // 9 → 34
    r.paginas.push({ data: SEG, palavras: 1000, area_xp: "lazer", atualizado_em: as(SEG, "22:00") }); // 10, só 6 cabem
    const d = xpDoDia(r, SEG);
    expect(d).toMatchObject({ xp: 40, bruto: 44, tetoAtingido: true });
    expect(d.porArea).toMatchObject({ trabalho: 25, conhecimento: 9, lazer: 6 });
  });

  it("o coringa não dá XP", () => {
    const r = vazio();
    r.coringas.push({ data_coberta: SEG });
    expect(xpDoDia(r, SEG).xp).toBe(0);
  });

  it("o dia é o de São Paulo (23:30 de segunda ainda é segunda)", () => {
    expect(diaLocal("2027-01-05T02:30:00Z")).toBe(SEG);
  });
});

describe("Nível", () => {
  it("subir do nível n para o n+1 custa 100 + 20 × n; começa no 1", () => {
    expect([custoDoNivel(1), custoDoNivel(2), custoDoNivel(4)]).toEqual([120, 140, 180]);
    expect(nivel(0)).toMatchObject({ nivel: 1, faltam: 120 });
    expect(nivel(119)).toMatchObject({ nivel: 1, faltam: 1 });
    expect(nivel(120)).toMatchObject({ nivel: 2, xpNoNivel: 0, faltam: 140 });
    expect(nivel(120 + 140 + 160 + 118)).toMatchObject({ nivel: 4, xpNoNivel: 118, faltam: 62 });
  });
});

describe("Rodada", () => {
  it("vai de domingo a sábado (nunca a semana ISO)", () => {
    expect(domingoDe("2027-01-03")).toBe("2027-01-03"); // domingo abre a semana
    expect(domingoDe("2027-01-09")).toBe("2027-01-03"); // sábado fecha
    expect(domingoDe("2027-01-10")).toBe("2027-01-10");
    expect(rodadaDoDia(T1, "2027-01-09")).toBe(1);
    expect(rodadaDoDia(T1, "2027-01-10")).toBe(2);
    expect(rodadaDoDia(T1, "2027-03-27")).toBe(12);
    expect(rodadaDoDia(T1, "2027-03-28")).toBeNull();
    expect(diaDaTemporada(T1, "2027-01-20")).toEqual({ dia: 18, total: 84 });
  });

  it("vencida com 5 dias vencidos de 7", () => {
    const r = vazio();
    vencerDias(r, "2027-01-03", 4);
    expect(resultadoDaRodada(T1, r, 1, "2027-01-10")).toMatchObject({ diasVencidos: 4, status: "perdida", faltam: 1 });
    vencer(r, "2027-01-08");
    expect(resultadoDaRodada(T1, r, 1, "2027-01-08")).toMatchObject({ diasVencidos: 5, status: "vencida", meta: 5 });
  });

  it("nas semanas leves (4 e 8), com 3", () => {
    const r = vazio();
    vencerDias(r, "2027-01-24", 3);
    expect(resultadoDaRodada(T1, r, 4, "2027-01-30")).toMatchObject({ leve: true, meta: 3, status: "vencida" });
    vencerDias(r, "2027-01-17", 3);
    expect(resultadoDaRodada(T1, r, 3, "2027-01-24")).toMatchObject({ leve: false, status: "perdida" });
  });

  it("antes do sábado a rodada está em andamento; depois, perdida", () => {
    const r = vazio();
    vencerDias(r, "2027-01-03", 2);
    expect(resultadoDaRodada(T1, r, 1, "2027-01-06").status).toBe("em_andamento");
    expect(resultadoDaRodada(T1, r, 1, "2027-01-10").status).toBe("perdida");
    expect(resultadoDaRodada(T1, r, 2, "2027-01-06").status).toBe("futura");
  });

  it("o coringa conta para a rodada", () => {
    const r = vazio();
    vencerDias(r, "2027-01-03", 4);
    r.coringas.push({ data_coberta: "2027-01-07" });
    expect(resultadoDaRodada(T1, r, 1, "2027-01-09").status).toBe("vencida");
  });
});

describe("Passe", () => {
  it("marcos liberados com 3, 6 e 9 rodadas vencidas acumuladas", () => {
    const lib = (n: number) => marcosDoPasse(MARCOS, n).map((m) => m.liberado);
    expect(lib(2)).toEqual([false, false, false]);
    expect(lib(3)).toEqual([true, false, false]);
    expect(lib(6)).toEqual([true, true, false]);
    expect(lib(9)).toEqual([true, true, true]);
    expect(proximoMarco(MARCOS, 4)).toMatchObject({ semana: 8, faltam: 2 });
  });

  it("marco liberado não volta a ser bloqueado", () => {
    const marcos = MARCOS.map((m) => (m.semana === 4 ? { ...m, liberado_em: as("2027-01-23") } : m));
    expect(marcosDoPasse(marcos, 2)[0].liberado).toBe(true);
  });
});

describe("Prêmio da temporada", () => {
  it("versão completa com 9 rodadas vencidas ou mais; mínima com menos", () => {
    expect(versaoDoPremio(12)).toBe("completa");
    expect(versaoDoPremio(9)).toBe("completa");
    expect(versaoDoPremio(8)).toBe("minima");
    expect(versaoDoPremio(0)).toBe("minima");
  });
});

describe("Ouro", () => {
  const base = (r = vazio(), extra: Partial<Parameters<typeof ouroDaTemporada>[0]> = {}) =>
    ouroDaTemporada({ temporada: T1, registros: r, rodadasVencidas: 0, marcosLiberados: [], baus: [], resgates: [], hoje: "2027-03-27", ...extra });

  it("+10 por dia vencido (com coringa também), +30 por rodada, +50 por projeto", () => {
    const r = vazio();
    vencerDias(r, "2027-01-03", 5);
    r.coringas.push({ data_coberta: "2027-01-08" });
    r.projetos.push({ id: "p", area: "corpo", status: "concluido", concluido_em: as("2027-01-20") });
    const o = base(r, { rodadasVencidas: 1 });
    expect(o.detalhe).toMatchObject({ diasVencidos: 6, projetos: 1 });
    expect(o.ganho).toBe(60 + 30 + 50);
  });

  it("+100 no marco da semana 4 e +150 no da semana 8", () => {
    expect(base(vazio(), { marcosLiberados: [4] }).ganho).toBe(100);
    expect(base(vazio(), { marcosLiberados: [4, 8] }).ganho).toBe(250);
    expect(base(vazio(), { marcosLiberados: [4, 8, 12] }).ganho).toBe(250); // o 12 é a viagem, não ouro
  });

  it("baú aberto soma +20 ou +40; o cupom não vira ouro", () => {
    const baus = [
      { rodada: "2027-01-03", premio: "ouro20" as const, aberto_em: as("2027-01-09") },
      { rodada: "2027-01-10", premio: "ouro40" as const, aberto_em: as("2027-01-16") },
      { rodada: "2027-01-17", premio: "cupom" as const, aberto_em: as("2027-01-23") },
      { rodada: "2027-01-24", premio: "ouro40" as const, aberto_em: null }, // ainda fechado
    ];
    expect(base(vazio(), { baus }).ganho).toBe(60);
  });

  it("pré-temporada não conta", () => {
    const r = vazio();
    vencerDias(r, "2026-12-27", 7); // semana antes de 03/01
    r.projetos.push({ id: "p", area: "corpo", status: "concluido", concluido_em: as("2027-01-02") });
    expect(base(r).ganho).toBe(0);
    expect(emPreTemporada(T1, "2027-01-02")).toBe(true);
    expect(emPreTemporada(T1, "2027-01-03")).toBe(false);
    expect(rodadaDoDia(T1, "2027-01-02")).toBeNull();
  });

  it("saldo nunca negativo; o resgate só passa se o saldo cobre o preço", () => {
    expect(podeResgatar(199, 200)).toEqual({ pode: false, preco: 200, faltam: 1 });
    expect(podeResgatar(200, 200)).toMatchObject({ pode: true });
    const gasto = base(vazio(), { resgates: [{ id: "x", preco_pago: 50, resgatado_em: as("2027-01-10") }] });
    expect(gasto.saldo).toBe(0); // mesmo com gasto maior que o ganho
  });

  it("resgate desfeito devolve o ouro; só dá para desfazer em até 24 h", () => {
    const r = vazio();
    vencerDias(r, "2027-01-03", 5);
    const resgate = { id: "x", preco_pago: 50, resgatado_em: as("2027-01-10", "10:00") };
    expect(base(r, { resgates: [resgate] }).saldo).toBe(0);
    expect(base(r, { resgates: [{ ...resgate, desfeito_em: as("2027-01-10", "11:00") }] }).saldo).toBe(50);
    expect(podeDesfazer(resgate, new Date(as("2027-01-11", "09:59")))).toBe(true);
    expect(podeDesfazer(resgate, new Date(as("2027-01-11", "10:01")))).toBe(false);
  });
});

describe("Baú", () => {
  it("só abre com a rodada vencida: no fim de rodada, ou no domingo seguinte sem o ritual", () => {
    expect(bauPodeAbrir(false, true, "2027-01-03", "2027-01-09")).toBe(false);
    expect(bauPodeAbrir(true, true, "2027-01-03", "2027-01-08")).toBe(true);
    expect(bauPodeAbrir(true, false, "2027-01-03", "2027-01-09")).toBe(false);
    expect(bauPodeAbrir(true, false, "2027-01-03", "2027-01-10")).toBe(true);
  });

  it("sorteio fixo por semana: recarregar mostra o mesmo prêmio", () => {
    const a = sorteioDoBau(USUARIO, "2027-01-03");
    for (let i = 0; i < 5; i++) expect(sorteioDoBau(USUARIO, "2027-01-03")).toBe(a);
  });

  it("sempre um dos 3 prêmios, e os 3 aparecem ao longo das semanas", () => {
    const vistos = new Set<string>();
    for (let s = 0; s < 52; s++) {
      const d = new Date(Date.UTC(2027, 0, 3 + 7 * s)).toISOString().slice(0, 10);
      const p = sorteioDoBau(USUARIO, d);
      expect(PREMIOS).toContain(p);
      vistos.add(p);
    }
    expect(vistos.size).toBe(3);
    expect(sorteioDoBau("outro-usuario", "2027-01-03")).toMatch(/ouro20|ouro40|cupom/);
  });

  it("cupom: metade do preço, arredondado para cima, válido até o fim da temporada", () => {
    expect([precoComCupom(50), precoComCupom(80), precoComCupom(75)]).toEqual([25, 40, 38]);
    expect(podeResgatar(40, 80, true)).toMatchObject({ pode: true, preco: 40 });
    expect(validadeDoCupom(T1)).toBe("2027-03-27");
    const c = { id: "c", valido_ate: "2027-03-27" };
    expect(cupomDisponivel(c, [], "2027-03-27")).toBe(true);
    expect(cupomDisponivel(c, [], "2027-03-28")).toBe(false);
  });

  it("cupom usado volta se o resgate for desfeito", () => {
    const resgate = { id: "r", preco_pago: 40, cupom_id: "c", resgatado_em: as("2027-02-01") };
    const usado = { id: "c", valido_ate: "2027-03-27", usado_em: as("2027-02-01"), resgate_id: "r" };
    expect(cupomDisponivel(usado, [resgate], "2027-02-01")).toBe(false);
    expect(cupomDisponivel(usado, [{ ...resgate, desfeito_em: as("2027-02-01", "13:00") }], "2027-02-01")).toBe(true);
  });
});

describe("Coringas", () => {
  it("2 por mês civil", () => {
    const r = vazio();
    expect(coringasDisponiveis(r.coringas, "2027-01")).toBe(2);
    r.coringas.push({ data_coberta: "2027-01-05" }, { data_coberta: "2027-01-12" });
    expect(coringasDisponiveis(r.coringas, "2027-01")).toBe(0);
    expect(podeUsarCoringa(r, "2027-01-20", "2027-01-20")).toMatchObject({ pode: false });
    expect(coringasDisponiveis(r.coringas, "2027-02")).toBe(2); // fevereiro recomeça
    expect(podeUsarCoringa(r, "2027-02-02", "2027-02-02").pode).toBe(true);
  });

  it("vale no próprio dia ou no seguinte, só em dia não vencido", () => {
    const r = vazio();
    expect(podeUsarCoringa(r, SEG, SEG).pode).toBe(true);
    expect(podeUsarCoringa(r, SEG, "2027-01-05").pode).toBe(true);
    expect(podeUsarCoringa(r, SEG, "2027-01-06").pode).toBe(false);
    vencer(r, SEG);
    expect(podeUsarCoringa(r, SEG, SEG)).toMatchObject({ pode: false, motivo: "Este dia já está vencido." });
  });
});

describe("Floresta", () => {
  const fase = (r: ReturnType<typeof vazio>, rodada: number, hoje: string) => faseDaArvore(resultadoDaRodada(T1, r, rodada, hoje));

  it("0 dias semente; 1 a 2 broto; 3 a 4 muda; rodada vencida árvore", () => {
    const esperado = ["semente", "broto", "broto", "muda", "muda", "arvore"];
    for (let n = 0; n <= 5; n++) {
      const r = vazio();
      vencerDias(r, "2027-01-03", n);
      expect(fase(r, 1, "2027-01-08")).toBe(esperado[n]);
    }
  });

  it("na semana leve: 0, 1, 2 e 3", () => {
    const esperado = ["semente", "broto", "muda", "arvore"];
    for (let n = 0; n <= 3; n++) {
      const r = vazio();
      vencerDias(r, "2027-01-24", n);
      expect(fase(r, 4, "2027-01-28")).toBe(esperado[n]);
    }
  });

  it("o coringa conta para a fase", () => {
    const r = vazio();
    vencerDias(r, "2027-01-03", 2);
    r.coringas.push({ data_coberta: "2027-01-05" });
    expect(fase(r, 1, "2027-01-06")).toBe("muda");
  });

  it("rodada encerrada sem vencer fica muda para sempre (mesmo com 0 dias)", () => {
    const r = vazio();
    expect(fase(r, 1, "2027-01-10")).toBe("muda");
    vencerDias(r, "2027-01-10", 4);
    expect(fase(r, 2, "2027-03-27")).toBe("muda");
  });

  it("sem escolha, nasce de novo a última espécie plantada", () => {
    const plantios = [
      { rodada: "2027-01-03", especie: "araucaria" },
      { rodada: "2027-01-17", especie: "ipe-amarelo" },
    ];
    expect(especieDaRodada(plantios, "2027-01-03")).toBe("araucaria");
    expect(especieDaRodada(plantios, "2027-01-10")).toBe("araucaria");
    expect(especieDaRodada(plantios, "2027-01-24")).toBe("ipe-amarelo");
    expect(especieDaRodada([], "2027-01-03")).toBeNull(); // a primeira é escolhida na abertura
  });

  it("estação pela rodada, recomeçando no verão a cada temporada", () => {
    const e = Array.from({ length: 12 }, (_, i) => estacaoDaRodada(i + 1));
    expect(e).toEqual(["verao", "verao", "verao", "outono", "outono", "outono", "inverno", "inverno", "inverno", "primavera", "primavera", "primavera"]);
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((r) => estacaoMudaNaRodada(r))).toEqual([4, 7, 10]);
  });
});

describe("Rotina na semana", () => {
  it("% de cada rotina na semana (dias feitos de 7)", () => {
    const r = vazio();
    for (const d of ["2027-01-03", "2027-01-04", "2027-01-06", "2027-01-08"]) marcar(r, "treino", d);
    marcar(r, "treino", "2027-01-10"); // outra semana
    const treino = r.rotinas.find((x) => x.id === "treino")!;
    expect(rotinaNaSemana(r, treino, "2027-01-03")).toEqual({ feitos: 4, de: 7, percentual: 57 });
  });
});

describe("Exemplo do fim da T1", () => {
  it("9 rodadas vencidas e 3 perdidas dão 9 árvores, 3 mudas e o prêmio completo", () => {
    const r = vazio();
    const perdidas = new Set([2, 5, 11]);
    for (let n = 1; n <= 12; n++) {
      const domingo = new Date(Date.UTC(2027, 0, 3 + 7 * (n - 1))).toISOString().slice(0, 10);
      vencerDias(r, domingo, perdidas.has(n) ? 2 : T1.semanas_leves.includes(n) ? 3 : 5);
    }
    const res = resultadosDaTemporada(T1, r, "2027-03-27");
    const fases = res.map(faseDaArvore);
    expect(fases.filter((f) => f === "arvore")).toHaveLength(9);
    expect(fases.filter((f) => f === "muda")).toHaveLength(3);
    const v = rodadasVencidas(res);
    expect(versaoDoPremio(v)).toBe("completa");
    expect(marcosDoPasse(MARCOS, v).every((m) => m.liberado)).toBe(true);
  });
});
