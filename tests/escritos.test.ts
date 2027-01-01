// Etapa 4b, parte 2: regras puras de "Escritos por mim".
import { describe, expect, it } from "vitest";
import {
  emFolhas, gravarTitulo, paginasDoLivro, primeiraFrase, periodoDaTemporada, secoesDoLivro, tituloDoLivro, volumeDaTemporada,
  dataNaFolha, diaEMes, TITULO_LIVRO_PADRAO, type DadosDoVolume, type Folha,
} from "../src/jogo/escritos";

// medida falsa: cada folha comporta 120 letras (título conta)
const letras = (f: Folha) => (f.titulo?.length ?? 0) + f.entradas.reduce((s, e) => s + (e.rotulo?.length ?? 0) + e.texto.length, 0);
const cabe120 = (f: Folha) => letras(f) <= 120;
const junta = (fs: Folha[]) => fs.flatMap((f) => f.entradas.map((e) => e.texto)).join(" ").replace(/\s+/g, " ").trim();

describe("o livro dele", () => {
  const pags = [
    { id: "c", data: "2027-01-12", texto: "Terceira.", palavras: 1, no_livro: true },
    { id: "a", data: "2027-01-05", texto: "Primeira.", palavras: 1, no_livro: true },
    { id: "b", data: "2027-01-08", texto: "Não marcada.", palavras: 2, no_livro: false },
    { id: "d", data: "2027-01-09", texto: "   ", palavras: 0, no_livro: true },
  ];
  it("só as páginas marcadas e com texto, por data", () => {
    expect(paginasDoLivro(pags).map((p) => p.id)).toEqual(["a", "c"]);
    expect(secoesDoLivro(pags, dataNaFolha).map((s) => s.titulo)).toEqual(["5 jan 2027", "12 jan 2027"]);
  });
  it("o nome: padrão quando vazio; grava null para vazio ou igual ao padrão; até 80 letras", () => {
    expect(tituloDoLivro(null)).toBe(TITULO_LIVRO_PADRAO);
    expect(tituloDoLivro("  Cartas ao rio ")).toBe("Cartas ao rio");
    expect(gravarTitulo("   ")).toBeNull();
    expect(gravarTitulo(TITULO_LIVRO_PADRAO)).toBeNull();
    expect(gravarTitulo("  Cartas   ao rio ")).toBe("Cartas ao rio");
    expect(gravarTitulo("x".repeat(120))).toHaveLength(80);
  });
});

describe("folhas: página comprida continua na seguinte, nunca corta", () => {
  const longo = Array.from({ length: 60 }, (_, i) => `palavra${i}`).join(" ") + "\n\nSegundo parágrafo, que também precisa caber.";
  it("todo o texto aparece, em ordem, e cada folha cabe", () => {
    const fs = emFolhas([{ tipo: "diario", titulo: "12 jan 2027", entradas: [{ texto: longo }], chave: "p1" }], cabe120);
    expect(fs.length).toBeGreaterThan(3);
    expect(junta(fs)).toBe(longo.replace(/\s+/g, " ").trim());
    expect(fs.every(cabe120)).toBe(true);
    expect(fs[0].titulo).toBe("12 jan 2027");
    expect(fs.slice(1).every((f) => f.segue && !f.titulo)).toBe(true);
    expect(fs.every((f) => f.chave.startsWith("p1:"))).toBe(true);
  });
  it("quebra entre palavras; uma palavra maior que a folha vai sozinha", () => {
    const fs = emFolhas([{ tipo: "diario", entradas: [{ texto: `curta ${"x".repeat(200)} fim` }], chave: "p" }], cabe120);
    expect(fs.map((f) => f.entradas[0].texto.trim())).toEqual(["curta", "x".repeat(200), "fim"]);
  });
  it("trechos do volume passam inteiros para a folha seguinte quando cabem nela", () => {
    const entradas = Array.from({ length: 6 }, (_, i) => ({ rotulo: `Rodada ${i + 1}.`, texto: "Treinar antes do trabalho e ler." }));
    const fs = emFolhas([{ tipo: "impresso", titulo: "O que funcionou", entradas, chave: "f" }], cabe120);
    expect(fs.flatMap((f) => f.entradas.map((e) => e.rotulo))).toEqual(entradas.map((e) => e.rotulo));
    expect(fs.every(cabe120)).toBe(true);
  });
});

describe("volume da temporada", () => {
  const base: DadosDoVolume = {
    temporada: { numero: 1, inicio: "2027-01-03", fim: "2027-05-01", semanas_leves: [] },
    hoje: "2027-01-20", modoJogo: true, vencidas: 2,
    resultados: [
      { rodada: 1, domingo: "2027-01-03", status: "vencida", diasVencidos: 5, leve: false }, { rodada: 2, domingo: "2027-01-10", status: "vencida", diasVencidos: 5, leve: false },
      { rodada: 3, domingo: "2027-01-17", status: "em_andamento", diasVencidos: 3, leve: false }, { rodada: 4, domingo: "2027-01-24", status: "futura", diasVencidos: 0, leve: false },
    ] as never,
    paginas: [
      { id: "1", data: "2027-01-04", texto: "A chuva parou cedo. Depois saí.", palavras: 6 },
      { id: "2", data: "2027-01-19", texto: "Sem ponto no fim da linha\nsegunda linha", palavras: 7 },
      { id: "3", data: "2026-12-30", texto: "Antes da temporada.", palavras: 3 },
      { id: "4", data: "2027-01-21", texto: "Depois de hoje.", palavras: 3 },
    ],
    livros: [{ status: "lido", terminado_em: "2027-01-15" }, { status: "lido", terminado_em: "2026-12-20" }, { status: "lendo", terminado_em: null }],
    rituais: [
      { tipo: "rodada", chave: "2027-01-03", notas: { funcionou: "Treinar antes do trabalho.", travou: "Dormir tarde." } },
      { tipo: "rodada", chave: "2027-01-10", notas: { funcionou: "  ", travou: "" } },
      { tipo: "mes", chave: "2027-01-01", notas: { deu_certo: "Ler antes de dormir.", travou: "Reuniões à noite.", repetir: "Outra coisa" } },
      { tipo: "mes", chave: "2026-12-01", notas: { deu_certo: "De outra temporada." } },
    ],
    dataCurta: diaEMes,
  };
  it("números da temporada até hoje; cada rodada vencida dá uma árvore adulta, mesmo sem espécie escolhida", () => {
    const v = volumeDaTemporada(base);
    expect(v.titulo).toBe("Temporada 1");
    expect(v.periodo).toBe("jan a mai 2027");
    expect(v.emConstrucao).toBe(true);
    expect(v.numeros).toEqual([
      { valor: "2", rotulo: "rodadas vencidas, de 3" }, { valor: "2", rotulo: "páginas escritas" }, { valor: "13", rotulo: "palavras" },
      { valor: "1", rotulo: "livro lido" }, { valor: "2", rotulo: "árvores adultas" },
    ]);
  });
  it("com o modo jogo desligado, saem rodadas e árvores", () => {
    expect(volumeDaTemporada({ ...base, modoJogo: false }).numeros.map((n) => n.rotulo)).toEqual(["páginas escritas", "palavras", "livro lido"]);
  });
  it("o que funcionou e o que travou: do fim de rodada e da Revisão do mês; a primeira frase de cada página", () => {
    const [funcionou, travou, frases] = volumeDaTemporada(base).secoes;
    expect(funcionou.entradas).toEqual([
      { rotulo: "Rodada 1.", texto: "Treinar antes do trabalho." }, { rotulo: "Janeiro.", texto: "Ler antes de dormir." },
      { texto: "Das suas respostas no fim de cada rodada e na Revisão do mês.", nota: true },
    ]);
    expect(travou.entradas.slice(0, 2).map((e) => e.texto)).toEqual(["Dormir tarde.", "Reuniões à noite."]);
    expect(frases.entradas.slice(0, 2)).toEqual([{ rotulo: "4 jan.", texto: "A chuva parou cedo." }, { rotulo: "19 jan.", texto: "Sem ponto no fim da linha" }]);
  });
  it("sem respostas, diz de onde elas vêm; depois do fim, deixa de estar em construção", () => {
    const v = volumeDaTemporada({ ...base, rituais: [], hoje: "2027-06-01" });
    expect(v.secoes[0].entradas).toEqual([{ texto: "Ainda sem respostas. Elas vêm do fim de cada rodada e da Revisão do mês.", nota: true }]);
    expect(v.emConstrucao).toBe(false);
    expect(periodoDaTemporada({ inicio: "2026-11-01", fim: "2027-03-27" })).toBe("nov 2026 a mar 2027");
  });
  it("primeira frase: até o primeiro ponto ou a primeira linha", () => {
    expect(primeiraFrase("Olá, mundo! E depois.")).toBe("Olá, mundo!");
    expect(primeiraFrase("  O valor era 3.5 mil reais e subiu. Fim")).toBe("O valor era 3.5 mil reais e subiu.");
    expect(primeiraFrase("Reticências… e mais")).toBe("Reticências…");
  });
});
