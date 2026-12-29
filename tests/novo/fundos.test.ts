// Novo Cerne: regras puras dos fundos e das cenas (docs/novo-cerne-fundos.md, seção 5).
import { describe, expect, it } from "vitest";
import { altDaCena, FUNDOS, fundoDoTema, fundoEmUso, INFO_FUNDO, passoDaCena, textosDaCena } from "../../src/jogo";

describe("fundos", () => {
  it("cada tema traz o próprio fundo; são 10 fundos", () => {
    expect(FUNDOS).toHaveLength(10);
    expect([fundoDoTema("brasa"), fundoDoTema("ametista"), fundoDoTema("meianoite"), fundoDoTema("grafite"), fundoDoTema("petroleo")])
      .toEqual(["campos", "bruma", "cidade", "janela", "cachoeira"]);
  });
  it("fundo escolhido vale sobre o do tema; sem arte, cai nos campos (nunca sem imagem)", () => {
    const tudo = () => true, nada = () => false;
    expect(fundoEmUso("petroleo", null, tudo)).toBe("cachoeira");
    expect(fundoEmUso("petroleo", "mar", tudo)).toBe("mar");
    expect(fundoEmUso("petroleo", "mar", nada)).toBe("campos");
    expect(fundoEmUso("petroleo", null, nada)).toBe("campos");
    expect(fundoEmUso("brasa", "inventado", nada)).toBe("campos");
  });
});

describe("cena da rodada", () => {
  it("semana normal: 0 a 5 passos, nunca passa de 5", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((d) => passoDaCena(d, 5))).toEqual([0, 1, 2, 3, 4, 5, 5, 5]);
  });
  it("semana leve: os dias 1, 2 e 3 mostram os passos 2, 3 e 5", () => {
    expect([0, 1, 2, 3, 4].map((d) => passoDaCena(d, 3))).toEqual([0, 2, 3, 5, 5]);
  });
  it("o passo depende só dos dias vencidos (o coringa já conta neles), não do fundo", () => {
    // trocar de fundo no meio da semana mantém o passo: a função nem recebe o fundo
    expect(passoDaCena(4, 5)).toBe(4);
  });
  it("textos: falta 1, faltam mais, vencida e semana leve", () => {
    const base = { rodada: 2, diasVencidos: 4, meta: 5, faltam: 1, vencida: false };
    expect(textosDaCena("lago", base)).toEqual({ linha: "Rodada 2 · rumo ao cume", titulo: "4 de 5 dias", frase: "Vença hoje e chegue ao cume. Se não der, você fica onde está." });
    expect(textosDaCena("mar", { ...base, diasVencidos: 2, faltam: 3 }).frase).toBe("Faltam 3 dias. Um dia que não der não apaga nada.");
    expect(textosDaCena("cidade", { ...base, diasVencidos: 5, faltam: 0, vencida: true })).toEqual({ linha: "Rodada 2 · a torre", titulo: "Torre acesa.", frase: "Rodada vencida. Os cinco andares estão acesos." });
    const leve = { rodada: 4, diasVencidos: 3, meta: 3, faltam: 0, vencida: true };
    expect(textosDaCena("estrada", leve)).toEqual({ linha: "Rodada 4 · até a chegada", titulo: "Cruzou a chegada.", frase: "Rodada vencida. Semana leve completa." });
    expect(textosDaCena("lago", leve).frase).toBe("Rodada vencida. A bandeira está lá em cima.");
  });
  it("todos os fundos têm textos e descrição da imagem", () => {
    for (const f of FUNDOS) {
      expect(INFO_FUNDO[f].falta1).toMatch(/^Vença hoje/);
      expect(altDaCena(f, 3)).toBeTruthy();
    }
    expect(altDaCena("lago", 4)).toBe("Trilha da montanha, 4 de 5 luzes acesas");
  });
});
