// Etapa 8b: cartões do seu dia (um teste por regra do docs/etapa8-planner.md).
import { describe, expect, it } from "vitest";
import * as motor from "../../src/jogo";
import {
  CARTAO_FOCO, FRASE_POUCOS_DADOS, cartaoDaRotina, cartoesDoHoje, diasSemNoMes, feitosHoje, horasEMinutos, leituraDosDados,
  minutosDeSono, resumoParaClaude, somarDias, tipoDaRotina, valorNoDia,
  type Cartao, type DadosCartao, type Registros, type RotinaCartao,
} from "../../src/jogo";

const HOJE = "2027-03-10"; // quarta
const DESDE = "2027-01-01";
const r = (x: Partial<RotinaCartao> & Pick<RotinaCartao, "id" | "nome">): RotinaCartao =>
  ({ area: "corpo", conta_para_o_dia: false, ativa: true, criado_em: `${DESDE}T08:00:00-03:00`, ...x });

const TREINO = r({ id: "treino", nome: "Treino" });
const LEITURA = r({ id: "leitura", nome: "Leitura", area: "conhecimento", unidade: "paginas", quantidade_completa: 20, quantidade_minima: 2 });
const AGUA = r({ id: "agua", nome: "Água", unidade: "copos", quantidade_completa: 8, quantidade_minima: 4 });
const SONO = r({ id: "sono", nome: "Sono", unidade: "min", quantidade_completa: 450, quantidade_minima: 360 });
const DOCE = r({ id: "doce", nome: "Dias sem doce", tipo: "evitar" });

function base(rotinas: RotinaCartao[] = [TREINO, LEITURA, AGUA, SONO, DOCE]): Registros {
  return { rotinas, versoes: [], registros: [], missoes: [], projetos: [], fases: [], blocos: [], paginas: [], coringas: [] };
}
const dados = (reg: Registros, metaFocoMin = 90): DadosCartao => ({ registros: reg, metaFocoMin });
const marca = (reg: Registros, id: string, dia: string, versao: "completa" | "minima" = "completa", quantidade: number | null = null) =>
  reg.registros.push({ rotina_id: id, data: dia, versao, quantidade, atualizado_em: `${dia}T09:00:00-03:00` });
const dow = (dia: string) => new Date(dia + "T12:00:00Z").getUTCDay();
const C = (x: RotinaCartao) => cartaoDaRotina(x);

describe("tipos de cartão", () => {
  it("quantidade, sim ou não, dias sem e sono", () => {
    expect(tipoDaRotina(LEITURA)).toBe("quantidade");
    expect(tipoDaRotina(AGUA)).toBe("quantidade");
    expect(tipoDaRotina(TREINO)).toBe("simnao");
    expect(tipoDaRotina(DOCE)).toBe("evitar");
    expect(tipoDaRotina(SONO)).toBe("sono");
  });
  it("lista vazia mostra todas as rotinas ativas e o Foco; a escolha manda na ordem", () => {
    const todas = cartoesDoHoje([TREINO, LEITURA, AGUA, r({ id: "x", nome: "X", ativa: false })], []);
    expect(todas.map((c) => c.id)).toEqual(["treino", "leitura", "agua", "foco"]);
    expect(cartoesDoHoje([TREINO, LEITURA, AGUA], ["agua", "foco", "treino", "sumiu"]).map((c) => c.id)).toEqual(["agua", "foco", "treino"]);
  });
});

describe("Sono", () => {
  it("23:20 → 06:30 dá 430 min (7h10); 00:30 → 07:00 dá 390", () => {
    expect(minutosDeSono("23:20", "06:30")).toBe(430);
    expect(horasEMinutos(430)).toBe("7h10");
    expect(minutosDeSono("00:30", "07:00")).toBe(390);
  });
  it("a noite fica no dia em que você acorda: completa a partir de 7h30, mínima a partir de 6h", () => {
    const reg = base();
    marca(reg, "sono", HOJE, "minima", minutosDeSono("23:20", "06:30"));
    const v = valorNoDia(C(SONO), dados(reg), HOJE);
    expect(v).toMatchObject({ valor: 430, feito: "minima", meta: 450 });
    expect(valorNoDia(C(SONO), dados(reg), somarDias(HOJE, -1)).valor).toBe(0);
  });
});

describe("Dias sem", () => {
  it("conta os dias no mês desde a criação; escorregar não zera os outros", () => {
    const reg = base();
    for (let d = "2027-03-01"; d <= HOJE; d = somarDias(d, 1)) if (d !== "2027-03-04") marca(reg, "doce", d);
    let m = diasSemNoMes(C(DOCE), dados(reg), HOJE);
    expect(m).toMatchObject({ feitos: 9, total: 10 });
    expect(m.dias.find((x) => x.dia === "2027-03-04")?.estado).toBe("nao");
    expect(m.marcos.map((x) => x.alcancado)).toEqual([true, false, false, false]);
    // "Escorreguei" só tira o registro de hoje
    reg.registros = reg.registros.filter((g) => !(g.rotina_id === "doce" && g.data === HOJE));
    m = diasSemNoMes(C(DOCE), dados(reg), HOJE);
    expect(m).toMatchObject({ feitos: 8, total: 10 });
    expect(m.dias.find((x) => x.dia === HOJE)?.estado).toBe("hoje");
  });
  it("um cartão criado no meio do mês conta a partir da criação", () => {
    const novo = r({ id: "tela", nome: "Dias sem tela", tipo: "evitar", criado_em: "2027-03-06T10:00:00-03:00" });
    const reg = base([novo]);
    marca(reg, "tela", "2027-03-07");
    expect(diasSemNoMes(C(novo), dados(reg), HOJE)).toMatchObject({ feitos: 1, total: 5 });
  });
  it("não existe contador de dias seguidos", () => {
    const nomes = Object.keys(motor).map((n) => n.toLowerCase());
    expect(nomes.filter((n) => /seguid|streak|sequencia|ofensiva/.test(n))).toEqual([]);
  });
});

describe("versão do dia", () => {
  it("mudar a meta hoje não muda ontem", () => {
    const reg = base([LEITURA]);
    reg.versoes = [
      { id: "v1", rotina_id: "leitura", vale_de: DESDE, area: "conhecimento", quantidade_completa: 20, quantidade_minima: 2, unidade: "paginas", conta_para_o_dia: false, combo_id: null, ordem_no_combo: null, ativa: true },
      { id: "v2", rotina_id: "leitura", vale_de: HOJE, area: "conhecimento", quantidade_completa: 30, quantidade_minima: 5, unidade: "paginas", conta_para_o_dia: false, combo_id: null, ordem_no_combo: null, ativa: true },
    ];
    const ontem = somarDias(HOJE, -1);
    marca(reg, "leitura", ontem, "completa", 20);
    marca(reg, "leitura", HOJE, "minima", 20);
    expect(valorNoDia(C(LEITURA), dados(reg), ontem)).toMatchObject({ feito: "completa", meta: 20 });
    expect(valorNoDia(C(LEITURA), dados(reg), HOJE)).toMatchObject({ feito: "minima", meta: 30, minima: 5 });
  });
});

describe("Feitos hoje", () => {
  it("conta cartões e Top 3, com a mínima valendo e o Foco com um bloco concluído", () => {
    const reg = base([TREINO, LEITURA]);
    marca(reg, "treino", HOJE, "minima");
    marca(reg, "leitura", HOJE, "minima", 2);
    reg.blocos.push({ area: "trabalho", inicio: `${HOJE}T09:00:00-03:00`, termino_previsto: `${HOJE}T09:45:00-03:00`, concluido: true, minutos_validos: 45, atualizado_em: `${HOJE}T09:45:00-03:00` });
    const cartoes = [C(TREINO), C(LEITURA), CARTAO_FOCO];
    const top = [{ id: "m1", status: "feita" as const }, { id: "m2", status: "aberta" as const }, null];
    expect(feitosHoje(cartoes, dados(reg), top, HOJE)).toEqual({ feitos: 4, total: 5 });
  });
});

describe("Leitura dos seus dados", () => {
  it("com menos de 14 dias de registro, a frase de dados insuficientes", () => {
    const novo = r({ id: "n", nome: "Alongar", criado_em: `${somarDias(HOJE, -13)}T08:00:00-03:00` });
    expect(leituraDosDados(C(novo), [], dados(base([novo])), HOJE)).toBe(FRASE_POUCOS_DADOS);
    const outro = r({ id: "n", nome: "Alongar", criado_em: `${somarDias(HOJE, -14)}T08:00:00-03:00` });
    expect(leituraDosDados(C(outro), [], dados(base([outro])), HOJE)).not.toBe(FRASE_POUCOS_DADOS);
  });

  it("1 · relação com o Sono: 10 dias de cada lado e 20 pontos ou mais", () => {
    const reg = base([TREINO, SONO]);
    // 56 dias até ontem: noites alternadas de 8h e 6h; treina em 9 de 10 das boas e 4 de 10 das outras
    let boa = 0, ruim = 0;
    for (let i = 1; i <= 56; i++) {
      const d = somarDias(HOJE, -i);
      const dormiuBem = i % 2 === 0;
      marca(reg, "sono", d, "minima", dormiuBem ? 480 : 360);
      if (dormiuBem ? boa++ % 10 < 9 : ruim++ % 10 < 4) marca(reg, "treino", d);
    }
    const frase = leituraDosDados(C(TREINO), [C(SONO)], dados(reg), HOJE)!;
    expect(frase).toMatch(/^Treino entrou em \d+% das manhãs depois de dormir 7h30 ou mais, contra \d+% nas outras\.$/);
  });

  it("1 · sem 10 dias de um dos lados, a relação não aparece", () => {
    const reg = base([TREINO, SONO]);
    for (let i = 1; i <= 56; i++) {
      const d = somarDias(HOJE, -i);
      marca(reg, "sono", d, "minima", i <= 9 ? 480 : 360); // só 9 noites boas
      if (i <= 9) marca(reg, "treino", d);
    }
    expect(leituraDosDados(C(TREINO), [C(SONO)], dados(reg), HOJE) ?? "").not.toMatch(/depois de dormir/);
  });

  it("2 · dia da semana mais fraco: 4 ocorrências e 25 pontos abaixo da média", () => {
    const reg = base([LEITURA]);
    for (let i = 1; i <= 56; i++) {
      const d = somarDias(HOJE, -i);
      if (dow(d) !== 5) marca(reg, "leitura", d, "completa", 20); // sexta nunca
    }
    expect(leituraDosDados(C(LEITURA), [], dados(reg), HOJE)).toBe("Sexta é o dia em que a leitura mais fica de fora.");
  });

  it("2 · abaixo de 25 pontos não conta como dia fraco", () => {
    const reg = base([TREINO]);
    // todos os dias a 75%, exceto sexta a 50%: 25 pontos abaixo da média geral? a média fica ~71%, então não
    for (let i = 1; i <= 56; i++) {
      const d = somarDias(HOJE, -i);
      const k = Math.floor(i / 7);
      if (dow(d) === 5 ? k % 2 === 0 : k % 4 !== 0) marca(reg, "treino", d);
    }
    expect(leituraDosDados(C(TREINO), [], dados(reg), HOJE) ?? "").not.toMatch(/Sexta é o dia/);
  });

  it("3 · tendência: 2 últimas semanas contra as 2 anteriores, 15% ou mais", () => {
    const reg = base([AGUA]);
    for (let i = 1; i <= 56; i++) marca(reg, "agua", somarDias(HOJE, -i), "minima", i <= 14 ? 7 : 5);
    expect(leituraDosDados(C(AGUA), [], dados(reg), HOJE)).toBe("Nas últimas 2 semanas, a água subiu de 5 para 7 copos por dia.");
  });

  it("4 · média de 14 dias contra a meta, quando nenhuma outra regra passa", () => {
    const reg = base([AGUA]);
    for (let i = 1; i <= 56; i++) marca(reg, "agua", somarDias(HOJE, -i), "minima", 6);
    expect(leituraDosDados(C(AGUA), [], dados(reg), HOJE)).toBe("Média de 6 copos nas últimas 2 semanas, 2 abaixo da meta.");
  });

  it("sono: a média usa só as noites registradas (noite sem registro não conta como 0 min)", () => {
    const reg = base([SONO]);
    // 56 dias de cartão, mas só 1 noite em cada 2 registrada, sempre com 7h
    for (let i = 1; i <= 56; i++) if (i % 2 === 0) marca(reg, "sono", somarDias(HOJE, -i), "completa", 420);
    const f = leituraDosDados(C(SONO), [], dados(reg), HOJE)!;
    expect(f).toBe("Média de 7h por noite nas últimas 2 semanas, 30 min abaixo da meta.");
    expect(f).not.toMatch(/0 min por noite|3h30/);
  });

  it("sono: com menos de 7 noites registradas nas 2 semanas, mostra a frase de poucos dados", () => {
    const reg = base([SONO]);
    marca(reg, "sono", somarDias(HOJE, -40), "completa", 420); // o cartão existe há mais de 14 dias
    for (const i of [1, 3, 5, 7, 9, 11]) marca(reg, "sono", somarDias(HOJE, -i), "completa", 420); // 6 noites
    expect(leituraDosDados(C(SONO), [], dados(reg), HOJE)).toBe(FRASE_POUCOS_DADOS);
    marca(reg, "sono", somarDias(HOJE, -13), "completa", 420); // 7 noites
    expect(leituraDosDados(C(SONO), [], dados(reg), HOJE)).toBe("Média de 7h por noite nas últimas 2 semanas, 30 min abaixo da meta.");
  });

  it("sono: a tendência compara só noites registradas; sem 7 em cada período, não compara", () => {
    const reg = base([SONO]);
    for (let i = 1; i <= 56; i++) if (i % 2 === 0) marca(reg, "sono", somarDias(HOJE, -i), "completa", i <= 14 ? 480 : 390);
    expect(leituraDosDados(C(SONO), [], dados(reg), HOJE)).toBe("Nas últimas 2 semanas, o sono subiu de 6h30 para 8h por noite.");
    const pouco = base([SONO]);
    for (let i = 1; i <= 56; i++) if (i % 4 === 0) marca(pouco, "sono", somarDias(HOJE, -i), "completa", i <= 14 ? 480 : 390);
    expect(leituraDosDados(C(SONO), [], dados(pouco), HOJE)).toBe(FRASE_POUCOS_DADOS);
  });

  it("sono: a correção é só da frase; o valor do dia sem registro continua 0", () => {
    const reg = base([SONO]);
    expect(valorNoDia(C(SONO), dados(reg), somarDias(HOJE, -1)).valor).toBe(0);
  });

  it("é a mesma frase o dia inteiro, mesmo registrando hoje", () => {
    const reg = base([AGUA]);
    for (let i = 1; i <= 56; i++) marca(reg, "agua", somarDias(HOJE, -i), "minima", 6);
    const manha = leituraDosDados(C(AGUA), [], dados(reg), HOJE);
    marca(reg, "agua", HOJE, "completa", 12);
    expect(leituraDosDados(C(AGUA), [], dados(reg), HOJE)).toBe(manha);
  });

  it("as frases descrevem e nunca cobram", () => {
    const reg = base();
    for (let i = 1; i <= 56; i++) {
      const d = somarDias(HOJE, -i);
      if (i % 3) marca(reg, "treino", d);
      marca(reg, "leitura", d, "minima", (i * 7) % 25);
      marca(reg, "agua", d, "minima", 3 + (i % 5));
      if (i % 4) marca(reg, "doce", d);
    }
    const todos = [TREINO, LEITURA, AGUA, SONO, DOCE].map(C);
    for (const c of todos) expect(leituraDosDados(c, todos, dados(reg), HOJE) ?? "").not.toMatch(/precisa|deveria|tem que|!|falhou/i);
  });
});

describe("Levar ao Claude", () => {
  it("o resumo tem números e metas, e nenhum texto de diário, missão, nota ou das versões", () => {
    const leitura = { ...LEITURA, versao_completa: "SEGREDO-VERSAO", versao_minima: "SEGREDO-MIN" } as RotinaCartao;
    const reg = base([leitura]);
    reg.missoes.push({ id: "m", status: "feita", titulo: "SEGREDO-MISSAO" });
    reg.paginas.push({ data: HOJE, palavras: 10, atualizado_em: HOJE, ...({ texto: "SEGREDO-DIARIO" } as object) });
    for (let i = 1; i <= 30; i++) if (dow(somarDias(HOJE, -i)) !== 5) marca(reg, "leitura", somarDias(HOJE, -i), "minima", 11);
    const c: Cartao = C(leitura);
    const txt = resumoParaClaude(c, dados(reg), HOJE);
    expect(txt).toMatch(/^Meu cartão Leitura no Cerne: meta de 20 páginas por dia \(mínima 2\)\. Nos últimos 30 dias: feito em \d+ dias, média de \d+ páginas, dia mais forte \w+, mais fraco sexta\./);
    expect(txt).not.toMatch(/SEGREDO/);
  });
});

describe("ordem padrão dos cartões", () => {
  it("as mais antigas primeiro; na mesma data, a ordem de chegada", () => {
    const r = (id: string, nome: string, criado_em: string) => ({ id, nome, criado_em, ativa: true, unidade: null } as any);
    const lista = cartoesDoHoje([r("z", "Água", "2027-01-05T10:00:00Z"), r("a", "Treino", "2027-01-01T10:00:00Z"), r("m", "Oração", "2027-01-01T10:00:00Z")], []);
    expect(lista.map((c) => c.nome)).toEqual(["Treino", "Oração", "Água", "Foco"]);
  });
});
