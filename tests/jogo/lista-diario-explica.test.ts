import { describe, expect, it } from "vitest";
import { AREAS, areasZeradas, custoDoNivelDaArea, diasComDiario, explica, listaDoDia, nivelDaArea, notaDoRitual, notaDoTexto, temNota, textoDaNota, type DadosInfo, type RotinaInfo, type TemaInfo } from "../../src/jogo";
import { marcar, vazio } from "./dados";

describe("nível de cada área", () => {
  it("10 XP para o 2, 15 para o 3, 20 para o 4", () => {
    expect([1, 2, 3].map(custoDoNivelDaArea)).toEqual([10, 15, 20]);
    expect(nivelDaArea(9)).toMatchObject({ nivel: 1, faltam: 1 });
    expect(nivelDaArea(10).nivel).toBe(2);
    expect(nivelDaArea(45).nivel).toBe(4);
  });
});

describe("lista do dia", () => {
  it("traz a principal e as rotinas marcadas, com o que já foi feito", () => {
    const r = vazio();
    marcar(r, "treino", "2027-01-04");
    const l = listaDoDia(r, "2027-01-04");
    expect(l[0].rotina).toBeNull();
    expect(l.filter((x) => x.feito).map((x) => x.rotina?.id)).toEqual(["treino"]);
  });
});

describe("Diário", () => {
  it("o texto da máquina vai e volta, com as linhas no lugar e o resto livre", () => {
    const t = "Funcionou: acordar cedo\nTravou: \nAmanhã começo por ligar para a agência\nO dia foi bom.\n\nJantamos juntos.";
    const n = notaDoTexto(t);
    expect(n).toEqual({ funcionou: "acordar cedo", travou: "", amanha: "ligar para a agência", livre: "O dia foi bom.\n\nJantamos juntos." });
    expect(notaDoTexto(textoDaNota(n))).toEqual(n);
  });
  it("sem nada escrito, começa com os três começos e não conta como anotação", () => {
    const vazia = notaDoRitual(null);
    expect(textoDaNota(vazia)).toBe("Funcionou: \nTravou: \nAmanhã começo por ");
    expect(temNota(notaDoTexto(textoDaNota(vazia)))).toBe(false);
  });
  it("marca os dias do mês com texto, humor ou energia", () => {
    const d = diasComDiario([
      { tipo: "fechamento", chave: "2027-01-05", notas: { livre: "oi" } }, { tipo: "fechamento", chave: "2027-01-06", notas: null },
      { tipo: "abertura", chave: "2027-01-07", notas: { livre: "x" } }, { tipo: "fechamento", chave: "2027-02-01", notas: { livre: "x" } },
    ], [{ data: "2027-01-08", humor: 4 }], "2027-01");
    expect([...d].sort()).toEqual(["2027-01-05", "2027-01-08"]);
  });
});

describe("botões de informação", () => {
  const rotina = { id: "x", nome: "Leitura", area: "conhecimento", conta_para_o_dia: true, ativa: true, versao_completa: "20 páginas", versao_minima: "2 páginas" } as RotinaInfo;
  const base: DadosInfo = { ligado: true, nomeDaArea: (a) => a, xpPorArea: { ...areasZeradas(), conhecimento: 12 }, rotina, rotinas: [rotina] };
  const temas: TemaInfo[] = ["dia", "rotina", "habitos", "top3", "rodada", "agenda", "escrever", "biblioteca", "ano", "vida", "metas", "temporada", "loja", "foco", "missoes", "diario", "dinheiro"];
  it("todo tema tem título e explicação", () => {
    for (const t of temas) { const i = explica(t, base); expect(i.titulo, t).toBeTruthy(); expect(i.linhas.length, t).toBeGreaterThan(0); }
  });
  it("a rotina diz quanto vale, se está na lista e quanto falta para o próximo nível", () => {
    const x = explica("rotina", base).linhas.map((l) => l.x).join(" ");
    expect(x).toContain("+1 XP"); expect(x).toContain("itens da sua lista"); expect(x).toContain("nível 2. Faltam 13 XP para o 3.");
    expect(explica("temporada", base).niveis).toHaveLength(AREAS.length);
  });
  it("com o modo jogo desligado, não fala de XP, ouro, nível nem dia vencido", () => {
    for (const t of temas.filter((x) => !["rodada", "temporada", "loja"].includes(x))) {
      const i = explica(t, { ...base, ligado: false });
      expect(i.niveis, t).toBeUndefined();
      expect(JSON.stringify(i), t).not.toMatch(/XP|ouro|nível|vence/i);
    }
  });
});
