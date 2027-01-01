// Novo Cerne (31/12): telas numa página só no computador, atalho da Biblioteca e menu "…".
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { IDBFactory } from "fake-indexeddb";
import { Sync, type Remoto } from "../../src/dados/sync";

const USER = "00000000-0000-4000-8000-0000000000ad";
let sync: Sync;

vi.mock("../../src/app/sessao", () => ({
  useSessao: () => ({ sync, sessao: { user: { id: USER, email: "pessoa@teste" } }, carregando: false }),
  useEstadoSync: () => ({ online: false, pendentes: 0, rejeitadas: 0, enviando: false, ultimaSync: "2027-01-20T12:00:00Z" }),
  sair: async () => {},
}));
vi.mock("../../src/app/captura", () => ({
  ENDERECO_CAPTURA: "https://exemplo", gerarToken: async () => "", listarTokens: async () => [], revogarToken: async () => {},
}));
vi.mock("../../src/app/agendaIphone", () => ({
  listarTokensAgenda: async () => [], trocarLinkAgenda: async () => "", linkLocal: () => null, linkWebcal: (s: string) => s,
}));
vi.mock("../../src/floresta/floresta.css", () => ({}));

const { Telas } = await import("../../src/App");
const { idDe } = await import("../../src/app/ids");
const { aplicarVersoes } = await import("../../src/app/versao");
const { diasDoMes } = await import("../../src/novo/agenda/AgendaNova");
const { CartaoBiblioteca } = await import("../../src/novo/biblioteca/CartaoBiblioteca");
const { ProvedorCelebrar } = await import("../../src/ui/Celebrar");
const { ProvedorConfirmar } = await import("../../src/ui/Confirmar");

const id = (n: number) => `21000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const as = (dia: string, h = "12:00") => `${dia}T${h}:00-03:00`;
const HOJE = "2027-01-20";

async function semear() {
  await sync.gravar("temporadas", { id: id(100), numero: 1, inicio: "2027-01-10", fim: "2027-05-01", semanas_leves: [4, 8] });
  await sync.gravar("rotinas", { id: id(1), nome: "Treino", area: "corpo", versao_completa: "40 min", versao_minima: "10 min", conta_para_o_dia: true, ativa: true, criado_em: as("2027-01-01") });
  await sync.gravar("rotinas_versoes", { id: id(11), rotina_id: id(1), vale_de: "2027-01-01", area: "corpo", conta_para_o_dia: true, ativa: true });
  await sync.gravar("rotinas_registro", { id: await idDe(USER, "registro", id(1), HOJE), rotina_id: id(1), data: HOJE, versao: "completa" });
  await sync.gravar("missoes", { id: id(31), titulo: "Fechar o relatório", area: "trabalho", status: "aberta", data_planejada: HOJE, posicao_top3: 1, origem: "manual" });
  await sync.gravar("missoes", { id: id(32), titulo: "Ideia solta", status: "entrada", origem: "manual" });
  // a árvore da rodada já plantada: sem ela, a abertura começa pela árvore
  await sync.gravar("plantios", { id: id(200), temporada_id: id(100), rodada: "2027-01-17", especie: "araucaria", variacao: 1 });
}

function abrir(rota: string) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <ProvedorCelebrar><ProvedorConfirmar><Telas /></ProvedorConfirmar></ProvedorCelebrar>
    </MemoryRouter>,
  );
}
/** Escolhe a versão como o botão faz: no aparelho e em preferencias. */
async function versao(app: "novo" | "antigo", agenda: "nova" | "antiga") {
  aplicarVersoes({ app, agenda });
  await sync.gravar("preferencias", { id: USER, versao_app: app, versao_agenda: agenda });
}

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(as(HOJE, "10:00")) });
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as never;
  (globalThis as any).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  (globalThis as any).IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.scrollTo = (() => {}) as never;
  Element.prototype.scrollIntoView = () => {};
  (globalThis as any).indexedDB = new IDBFactory();
  const offline: Remoto = {
    gravar: async () => { throw new TypeError("Failed to fetch"); }, apagar: async () => { throw new TypeError("Failed to fetch"); },
    buscarDesde: async () => { throw new TypeError("Failed to fetch"); }, listarIds: async () => { throw new TypeError("Failed to fetch"); },
  };
  sync = await Sync.abrir(USER, offline, { autoEnviar: false });
  await semear();
}, 30_000);
afterAll(() => { vi.useRealTimers(); });
afterEach(cleanup);

describe("o mês só com as semanas dele", () => {
  it("começa no domingo, termina no sábado e tem de 4 a 6 semanas", () => {
    for (const [dia, semanas, ini, fim] of [
      ["2027-01-20", 6, "2026-12-27", "2027-02-06"], ["2026-02-10", 4, "2026-02-01", "2026-02-28"], ["2027-04-15", 5, "2027-03-28", "2027-05-01"],
    ] as const) {
      const d = diasDoMes(dia as never);
      expect([d.length / 7, d[0], d[d.length - 1]]).toEqual([semanas, ini, fim]);
    }
  });
});

describe("cartão Biblioteca no Hoje", () => {
  const cartao = (livros?: unknown[]) => render(<MemoryRouter><CartaoBiblioteca jogo={{ tabelas: { livros } } as never} /></MemoryRouter>);
  it("não aparece enquanto o app não tem a Biblioteca", () => { expect(cartao(undefined).container.innerHTML).toBe(""); });
  it("sem livro, convida a pôr um", () => { const { container } = cartao([]); expect(container.textContent).toContain("Pôr um livro"); expect(container.textContent).toContain("0"); });
  it("com livro em leitura, mostra a página e leva à Biblioteca", () => {
    const { container, getByRole } = cartao([{ id: "a", titulo: "Livro de teste", status: "lendo", modelo: "vinho", paginas: 256, pagina_atual: 148 }]);
    expect(container.textContent).toContain("148"); expect(container.textContent).toContain("de 256 páginas");
    expect(getByRole("link", { name: "Continuar a leitura de Livro de teste" }).getAttribute("href")).toBe("/biblioteca");
  });
});

describe("telas abertas e menu", () => {
  it("a barra de passos da Abertura tem um traço por passo, com o passo atual aceso", async () => {
    await versao("novo", "nova");
    const { container } = abrir("/ritual/abertura");
    await waitFor(() => expect(container.querySelector(".t-cab .passos")).toBeTruthy());
    expect(container.querySelectorAll(".t-cab .passos > span").length).toBe(2);
    expect(container.querySelectorAll(".t-cab .passos > span.feito").length).toBe(1);
    expect(container.querySelector(".t-cab .t-num")).toBeTruthy();
  });
  it("no Novo, o Mural é uma tela própria, com Voltar e sem as abas da agenda antiga", async () => {
    await versao("novo", "nova");
    const { container, getByRole } = abrir("/agenda/mural");
    await waitFor(() => expect(getByRole("heading", { level: 1, name: "Mural" })).toBeTruthy());
    expect(container.querySelector(".abas-agenda")).toBeNull();
    expect(container.querySelector(".n-voltar")).toBeTruthy();
    await act(async () => { container.querySelector<HTMLButtonElement>(".mural-cab .botao-principal")!.click(); });
    await waitFor(() => expect(getByRole("dialog")).toBeTruthy());
  });
  it("no Antigo, o Mural continua como aba da Agenda", async () => {
    await versao("antigo", "antiga");
    const { container, getByRole } = abrir("/agenda/mural");
    await waitFor(() => expect(getByRole("heading", { level: 1, name: "Agenda" })).toBeTruthy());
    expect(container.querySelectorAll(".abas-agenda a").length).toBe(3);
    expect(container.querySelector(".mural-cab")).toBeNull();
  });
  it("no Antigo, o número grande não aparece", async () => {
    await versao("antigo", "antiga");
    const { container } = abrir("/ritual/abertura");
    await waitFor(() => expect(container.querySelector(".passos")).toBeTruthy());
    expect(container.querySelector(".t-num")).toBeNull();
  });
  it("o menu … leva a Dinheiro e à Revisão do mês", async () => {
    await versao("novo", "nova");
    const { container } = abrir("/");
    await waitFor(() => expect(container.querySelector(".n-anel")).toBeTruthy());
    const mais = [...container.querySelectorAll("button")].find((b) => /mais/i.test(b.getAttribute("aria-label") ?? "") || b.textContent?.trim() === "…")!;
    await act(async () => { mais.click(); });
    await waitFor(() => expect(document.querySelector('a[href="/dinheiro"]')).toBeTruthy());
    expect(document.querySelector('a[href="/revisao"]')).toBeTruthy();
  });
});
