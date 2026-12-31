// Máquina do Novo Cerne (Etapa 3): regras sem tela nem som.
import { describe, expect, it } from "vitest";
import { anguloDoGancho, batidaDe, BATIDA_DO_SOM_S, CORTES, deveTocarSino, diferenca, GANCHOS, ORDEM, SINO_DEPOIS_S, sortearSemRepetir, TEMPO } from "../../src/novo/maquina/regras";
import { comOpcao, comSom, contrasteDoPar, OPCOES, OPCOES_PADRAO, opcoesDe, parPassa, somLigado } from "../../src/novo/maquina/opcoes";
import { fimDaUltimaFrase } from "../../src/novo/maquina/CartaoEscrever";
import { efeitosDe } from "../../src/ui/maquina";

describe("dados da máquina", () => {
  it("38 ganchos, na ordem do leque, com Ç próprio", () => {
    expect(GANCHOS).toHaveLength(38);
    expect(ORDEM).toHaveLength(38);
    expect(ORDEM).toContain("ç");
    expect(CORTES.tecla).toHaveLength(12);
  });
  it("o gancho sobe em 52 ms, fica 14 e volta em 92; a batida do som está a 50 ms", () => {
    expect(TEMPO).toEqual({ sobe: 52, fica: 14, desce: 92, acento: 46 });
    expect(anguloDoGancho(0)).toBe(0);
    expect(anguloDoGancho(52)).toBeCloseTo(Math.PI / 2);
    expect(anguloDoGancho(60)).toBeCloseTo(Math.PI / 2);
    expect(anguloDoGancho(52 + 14 + 92)).toBe(-1);
    expect(BATIDA_DO_SOM_S).toBe(0.05);
  });
});

describe("que ganchos cada letra usa", () => {
  it("letra comum: um gancho, a letra aparece na batida", () => {
    const b = batidaDe("a");
    expect(b.teclas).toEqual(["a"]);
    expect(b.ganchos).toEqual([ORDEM.indexOf("a")]);
    expect(b.esperaMs).toBe(52);
    expect(b.maiuscula).toBe(false);
  });
  it("acento: dois ganchos, a marca primeiro, 46 ms entre eles", () => {
    const b = batidaDe("á");
    expect(b.teclas).toEqual(["´", "a"]);
    expect(b.acento).toBe(true);
    expect(b.esperaMs).toBe(52 + 46);
    expect(batidaDe("ã").teclas).toEqual(["~", "a"]);
  });
  it("maiúscula desce o cesto; Ç tem gancho e tecla próprios", () => {
    expect(batidaDe("O").maiuscula).toBe(true);
    expect(batidaDe("Ç")).toMatchObject({ teclas: ["ç"], acento: false, maiuscula: true });
    expect(batidaDe("ç").ganchos[0]).toBe(ORDEM.indexOf("ç"));
  });
  it("o que entrou e o que saiu entre dois textos", () => {
    expect(diferenca("Olá", "Olá,")).toEqual({ inicio: 3, entrou: ",", saiu: 0 });
    expect(diferenca("ação", "aão")).toEqual({ inicio: 1, entrou: "", saiu: 1 });
  });
});

describe("som", () => {
  it("sorteia sem repetir a anterior", () => {
    const seq = [0.0, 0.0, 0.5, 0.5, 0.99, 0.99];
    let i = 0;
    const rnd = () => seq[i++];
    let ant: number | undefined;
    const saidas: number[] = [];
    for (let k = 0; k < seq.length; k++) { ant = sortearSemRepetir(12, ant, rnd); saidas.push(ant); }
    for (let k = 1; k < saidas.length; k++) expect(saidas[k]).not.toBe(saidas[k - 1]);
    expect(saidas).toEqual([0, 1, 6, 7, 11, 0]);
    for (let k = 0; k < 500; k++) { const v = sortearSemRepetir(12, 5); expect(v).not.toBe(5); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(12); }
    expect(sortearSemRepetir(1, 0)).toBe(0);
  });

  it("o sino toca pela posição real do cursor, ao cruzar a marca de 5 letras", () => {
    const larg = 300, letra = 10; // marca: x ≥ 250
    expect(deveTocarSino({ linha: 0, x: 240 }, { linha: 0, x: 252 }, larg, letra)).toBe(true);
    expect(deveTocarSino({ linha: 0, x: 252 }, { linha: 0, x: 262 }, larg, letra)).toBe(false); // já tocou
    expect(deveTocarSino({ linha: 0, x: 200 }, { linha: 0, x: 212 }, larg, letra)).toBe(false); // longe do fim
    expect(deveTocarSino({ linha: 0, x: 290 }, { linha: 32, x: 12 }, larg, letra)).toBe(false); // linha nova
    // letras largas (Special Elite): a mesma quantidade de letras, outra posição
    expect(deveTocarSino({ linha: 0, x: 245 }, { linha: 0, x: 258 }, larg, letra)).toBe(true);
    expect(SINO_DEPOIS_S).toBe(0.09);
  });
});

describe("opções da máquina", () => {
  it("o padrão é a escolha do Lucas", () => {
    expect(opcoesDe(undefined)).toEqual({ cena: "maquina", papel: "creme", pauta: "nao", letra: "elite", tinta: "preta", fita: "nova", som: "hermes", sino: "sino", ret: "toda", vol: 0.8 });
    expect(opcoesDe({ som: true, sino: false, novo: { papel: "kraft", letra: "nada" } })).toMatchObject({ papel: "kraft", letra: "elite" });
  });

  it("gravar uma opção não apaga as outras chaves, e o Antigo ignora a do Novo", () => {
    const antes = { som: false, sino: true, batida: false, cursor: true, textura: true, telaCheia: false, novo: { papel: "noite", tinta: "azul" } };
    const depois = comOpcao(antes, { letra: "plex" });
    expect(depois).toEqual({ ...antes, novo: { papel: "noite", tinta: "azul", letra: "plex" } });
    expect(antes.novo).toEqual({ papel: "noite", tinta: "azul" }); // não muda o original
    expect(comSom(depois, true)).toEqual({ ...depois, som: true });
    expect(somLigado(depois)).toBe(false);
    expect(somLigado({})).toBe(true);
    // o Antigo lê os mesmos interruptores e grava com o resto junto (a chave novo vai junto)
    const doAntigo = efeitosDe(depois);
    expect(doAntigo).toMatchObject({ som: false, sino: true, batida: false });
    expect({ ...doAntigo, som: true }).toHaveProperty("novo", depois.novo);
  });

  it("todo par de folha e tinta que aparece passa de 4,5:1", () => {
    for (const papel of Object.keys(OPCOES.papel) as (keyof typeof OPCOES.papel)[])
      for (const tinta of Object.keys(OPCOES.tinta) as (keyof typeof OPCOES.tinta)[])
        for (const fita of ["nova", "gasta"] as const)
          if (parPassa(papel, tinta, fita)) expect(contrasteDoPar(papel, tinta, fita)).toBeGreaterThanOrEqual(4.5);
    expect(parPassa(OPCOES_PADRAO.papel, OPCOES_PADRAO.tinta, OPCOES_PADRAO.fita)).toBe(true);
    expect(contrasteDoPar("creme", "preta")).toBeGreaterThan(14);
  });
});

describe("cartão Escrever no Hoje", () => {
  it("mostra o fim da última frase, cortado numa palavra", () => {
    expect(fimDaUltimaFrase("")).toBe("");
    expect(fimDaUltimaFrase("Curta.")).toBe("Curta.");
    expect(fimDaUltimaFrase("Primeira linha.\nA chuva parou antes das seis e a folha já esperava no rolo da máquina.\n\n"))
      .toBe("…esperava no rolo da máquina.");
  });
});
