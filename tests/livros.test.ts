// Biblioteca (Novo Cerne, Etapa 4a): regras puras dos livros.
import { describe, expect, it, vi } from "vitest";
import {
  cabeNaLombada, comecarLivro, encherPrateleiras, escolherModelo, faltam, giroNaPilha, lerDigitado, lerPaginas, lidosNoAno, tituloLidos,
  lombadaLisa, medidaDaLombada, mesmoLivro, MODELOS, montarPilhas, NOMES_MODELOS, ordenarBiblioteca, paginaValida, somarPaginas,
  terminarLivro, textoDaLombada, type Livro, type ModeloLivro,
} from "../src/jogo/livros";
import { criarBusca, lerResposta, urlDaBusca } from "../src/novo/biblioteca/busca";

const livro = (n: number, p: Partial<Livro> = {}): Livro => ({
  id: `l${String(n).padStart(3, "0")}`, titulo: `Livro ${n}`, autor: "Autor", paginas: 200, pagina_atual: 0, status: "quero",
  modelo: "vinho", comecado_em: null, terminado_em: null, criado_em: `2027-01-${String((n % 28) + 1).padStart(2, "0")}T10:00:00Z`, ...p,
});

function contraste(a: string, b: string) {
  const lum = (h: string) => {
    const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

describe("modelo de cada livro", () => {
  it("12 modelos, 6 lisos", () => {
    expect(NOMES_MODELOS).toHaveLength(12);
    expect(NOMES_MODELOS.filter(lombadaLisa).sort()).toEqual(["ameixa", "areia", "grafite", "marinho", "musgo", "petroleo"]);
  });

  it("o menos usado, evitando os 3 últimos; empate pelo hash do título (sempre o mesmo)", () => {
    const usados: ModeloLivro[] = [];
    for (let i = 0; i < 24; i++) usados.push(escolherModelo(`Livro ${i}`, usados));
    // cada modelo aparece 2 vezes em 24 livros curtos
    for (const m of NOMES_MODELOS) expect(usados.filter((x) => x === m)).toHaveLength(2);
    // nunca repete um dos 3 últimos
    for (let i = 3; i < usados.length; i++) expect(usados.slice(i - 3, i)).not.toContain(usados[i]);
    expect(escolherModelo("Dom Casmurro", [])).toBe(escolherModelo("Dom Casmurro", []));
  });

  it("título longo vai só para lombada lisa e quebra em duas linhas", () => {
    const longo = "Memórias póstumas de Brás Cubas e outras histórias";
    const m = escolherModelo(longo, []);
    expect(lombadaLisa(m)).toBe(true);
    expect(cabeNaLombada(longo, m)).toBe(false);
    expect(textoDaLombada(longo, "Machado de Assis", m, medidaDaLombada(longo, 368).a).duasLinhas).toBe(true);
    // título curto numa lombada lisa: cabe numa linha e leva o sobrenome
    expect(textoDaLombada("Walden", "Henry David Thoreau", "marinho", 160)).toEqual({ duasLinhas: false, sobrenome: "Thoreau" });
    expect(textoDaLombada("Walden", "Henry David Thoreau", "vinho", 160).sobrenome).toBeNull();
  });

  it("os títulos passam de 4,5:1 na lombada e na capa", () => {
    for (const m of NOMES_MODELOS) {
      expect(contraste(MODELOS[m].titulo, MODELOS[m].capa), m).toBeGreaterThanOrEqual(4.5);
      expect(contraste(MODELOS[m].textoCapa, MODELOS[m].capa), m).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("espessura", () => {
  it("segue o número de páginas; sem número conta como 240", () => {
    expect(medidaDaLombada("Dom", null).w).toBe(medidaDaLombada("Dom", 240).w);
    expect(medidaDaLombada("Dom", 96).w).toBe(26); // fino tem um mínimo
    expect(medidaDaLombada("Dom", 600).w).toBe(49);
    expect(medidaDaLombada("Dom", 1544).w).toBe(56); // grosso tem um máximo
    expect(medidaDaLombada("Dom", 600).w).toBeGreaterThan(medidaDaLombada("Dom", 300).w);
    // título longo nunca fica fino demais para duas linhas
    expect(medidaDaLombada("Triste fim de Policarpo Quaresma", 96).w).toBe(40);
  });
});

describe("o que ele digita", () => {
  it("depois da vírgula vira o autor", () => {
    expect(lerDigitado("Moby Dick, Herman Melville")).toEqual({ titulo: "Moby Dick", autor: "Herman Melville" });
    expect(lerDigitado("  Walden ")).toEqual({ titulo: "Walden", autor: "" });
  });
  it("número de páginas: só algarismos, de 1 a 20.000", () => {
    expect(lerPaginas("592")).toBe(592);
    expect(lerPaginas("1.056")).toBe(1056);
    expect(lerPaginas("")).toBeNull();
    expect(lerPaginas("0")).toBeNull();
    expect(lerPaginas("20001")).toBeNull();
  });
  it("mesmo livro sem contar acento e maiúscula", () => {
    expect(mesmoLivro({ titulo: "Memórias Póstumas", autor: "Machado de Assis" }, { titulo: "memorias postumas", autor: "MACHADO DE ASSIS " })).toBe(true);
    expect(mesmoLivro({ titulo: "Walden", autor: "" }, { titulo: "Walden", autor: "Thoreau" })).toBe(false);
  });
});

describe("estante e mesa", () => {
  it("Quero ler do mais novo; Lidos do terminado mais recente", () => {
    const ls = [livro(1), livro(2), livro(3, { status: "lido", terminado_em: "2027-01-05" }), livro(4, { status: "lido", terminado_em: "2027-01-09" }), livro(5, { status: "lendo" })];
    const o = ordenarBiblioteca(ls);
    expect(o.quero.map((l) => l.id)).toEqual(["l002", "l001"]);
    expect(o.lidos.map((l) => l.id)).toEqual(["l004", "l003"]);
    expect(o.lendo?.id).toBe("l005");
  });

  it("enche as prateleiras pela espessura e devolve o que sobra", () => {
    const ls = Array.from({ length: 30 }, (_, i) => livro(i)); // 200 páginas: 31 px + 1
    const { fileiras, sobra } = encherPrateleiras(ls, 300, 2);
    expect(fileiras.map((f) => f.length)).toEqual([9, 9]);
    expect(sobra).toHaveLength(12);
    expect(encherPrateleiras([], 300, 1)).toEqual({ fileiras: [], sobra: [] });
  });

  it("pilhas de até 6: 2 no celular, até 5 no computador; o resto fica guardado", () => {
    const s = Array.from({ length: 40 }, (_, i) => livro(i));
    const cel = montarPilhas(s, false);
    expect(cel.pilhas.map((p) => p.length)).toEqual([6, 6]);
    expect(cel.guardados).toBe(28);
    const pc = montarPilhas(s, true);
    expect(pc.pilhas).toHaveLength(5);
    expect(pc.guardados).toBe(10);
    expect(montarPilhas(s.slice(0, 7), true).pilhas.map((p) => p.length)).toEqual([4, 3]);
    expect(montarPilhas([], true)).toEqual({ pilhas: [], guardados: 0 });
  });

  it("o giro sai do título: a pilha não muda sozinha", () => {
    expect(giroNaPilha("Walden")).toBe(giroNaPilha("Walden"));
    for (const t of ["A", "Walden", "Dom Casmurro", "Guerra e paz"]) {
      expect(giroNaPilha(t)).toBeGreaterThanOrEqual(-36);
      expect(giroNaPilha(t)).toBeLessThanOrEqual(-18);
    }
  });
});

describe("leitura", () => {
  it("um livro por vez: começar outro devolve o atual guardando a página", () => {
    const ls = [livro(1, { status: "lendo", pagina_atual: 120, comecado_em: "2027-01-02" }), livro(2)];
    expect(comecarLivro(ls, "l002", "2027-01-20")).toEqual([
      { id: "l001", status: "quero" },
      { id: "l002", status: "lendo", terminado_em: null, comecado_em: "2027-01-20" },
    ]);
  });

  it("a página nunca passa da última, nem fica abaixo de zero", () => {
    expect(somarPaginas({ paginas: 100, pagina_atual: 98 }, 5)).toBe(100);
    expect(somarPaginas({ paginas: null, pagina_atual: 212 }, 5)).toBe(217);
    expect(paginaValida({ paginas: 100 }, -3)).toBe(0);
    expect(faltam({ paginas: 592, pagina_atual: 212 })).toBe(380);
    expect(faltam({ paginas: null, pagina_atual: 212 })).toBeNull();
  });

  it("terminar grava hoje e vai para Lidos; conta no ano certo", () => {
    expect(terminarLivro(livro(1, { status: "lendo", paginas: 300, pagina_atual: 280 }), "2027-01-20")).toEqual({ id: "l001", status: "lido", terminado_em: "2027-01-20", pagina_atual: 300 });
    expect(terminarLivro(livro(1, { paginas: null, pagina_atual: 90 }), "2027-01-20").pagina_atual).toBe(90);
    const ls = [livro(1, { status: "lido", terminado_em: "2027-01-03" }), livro(2, { status: "lido", terminado_em: "2026-12-30" }), livro(3)];
    expect(lidosNoAno(ls, 2027)).toBe(1);
  });
});

describe("busca na Open Library", () => {
  it("monta o endereço com os campos combinados", () => {
    expect(urlDaBusca("dom casmurro")).toBe("https://openlibrary.org/search.json?q=dom+casmurro&lang=pt&limit=5&fields=key%2Ctitle%2Cauthor_name%2Cnumber_of_pages_median");
  });

  it("lê até 4 opções, sem repetir, com páginas só se vierem", () => {
    const docs = [
      { key: "/works/1", title: "Dom Casmurro", author_name: ["Machado de Assis"], number_of_pages_median: 256 },
      { key: "/works/2", title: "Dom Casmurro", author_name: ["Machado de Assis"] },
      { key: "/works/3", title: "Dom Casmurro (edição comentada)" },
      { key: "/works/4", title: "", author_name: ["X"] },
      { key: "/works/5", title: "Quincas Borba", author_name: ["Machado de Assis"], number_of_pages_median: 0 },
      { key: "/works/6", title: "Helena", author_name: ["Machado de Assis"], number_of_pages_median: 288.4 },
      { key: "/works/7", title: "Iaiá Garcia" },
    ];
    expect(lerResposta({ docs })).toEqual([
      { titulo: "Dom Casmurro", autor: "Machado de Assis", paginas: 256 },
      { titulo: "Dom Casmurro (edição comentada)", autor: "", paginas: null },
      { titulo: "Quincas Borba", autor: "Machado de Assis", paginas: null },
      { titulo: "Helena", autor: "Machado de Assis", paginas: 288 },
    ]);
    expect(lerResposta(null)).toEqual([]);
    expect(lerResposta({ docs: "x" })).toEqual([]);
  });

  it("erro ou sem internet: nenhuma sugestão, sem lançar erro", async () => {
    const buscar = criarBusca(async () => { throw new TypeError("Failed to fetch"); });
    expect(await buscar("walden", new AbortController().signal)).toEqual([]);
    const ruim = criarBusca(async () => new Response("x", { status: 503 }));
    expect(await ruim("walden", new AbortController().signal)).toEqual([]);
  });

  it("no máximo 1 consulta por segundo", async () => {
    vi.useFakeTimers();
    let t = 0;
    const chamadas: number[] = [];
    const buscar = criarBusca(async () => { chamadas.push(t); return new Response(JSON.stringify({ docs: [] })); }, () => t);
    await buscar("wal", new AbortController().signal);
    const segunda = buscar("wald", new AbortController().signal);
    t = 400;
    await vi.advanceTimersByTimeAsync(1000);
    t = 1000;
    await segunda;
    expect(chamadas).toHaveLength(2);
    vi.useRealTimers();
  });

  it("consulta cancelada não chega a sair", async () => {
    let saiu = 0;
    const buscar = criarBusca(async () => { saiu++; return new Response("{}"); });
    await buscar("a", new AbortController().signal);
    const c = new AbortController();
    const p = buscar("ab", c.signal);
    c.abort();
    expect(await p).toEqual([]);
    expect(saiu).toBe(1);
  });
  it("busca: tira as marcas invisíveis do catálogo", () => {
    const [a] = lerResposta({ docs: [{ title: "\u0098A \u009cpeste", author_name: ["  Albert\u200b  Camus "] }] });
    expect(a).toEqual({ titulo: "A peste", autor: "Albert Camus", paginas: null });
  });
  it("título do alto: singular só com um livro", () => {
    expect(tituloLidos(0, 2027)).toBe("livros lidos em 2027");
    expect(tituloLidos(1, 2027)).toBe("livro lido em 2027");
    expect(tituloLidos(2, 2027)).toBe("livros lidos em 2027");
  });
});
