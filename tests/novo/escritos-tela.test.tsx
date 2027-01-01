// Novo Cerne, Etapa 4b (parte 2): "Escritos por mim" na Biblioteca e "Pôr no livro" na tela Escrever.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { IDBFactory } from "fake-indexeddb";
import { Sync, type Remoto } from "../../src/dados/sync";

const USER = "00000000-0000-4000-8000-0000000000bd";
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
vi.mock("../../src/app/avisos", async (orig) => ({ ...(await orig<object>()), estadoDoAparelho: async () => estadoAparelho }));
let estadoAparelho = "desligado";

const { Telas } = await import("../../src/App");
const { idDe } = await import("../../src/app/ids");
const { aplicarModoJogo } = await import("../../src/app/modoJogo");
const { aplicarVersoes } = await import("../../src/app/versao");
const { ProvedorCelebrar } = await import("../../src/ui/Celebrar");
const { ProvedorConfirmar } = await import("../../src/ui/Confirmar");

const id = (n: number) => `45000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const as = (dia: string, h = "12:00") => `${dia}T${h}:00-03:00`;
const HOJE = "2027-01-20";

const SEGREDO = "A chuva parou antes das seis e ninguém mais soube.";
const pag = (n: number, data: string, texto: string, no_livro: boolean) => ({ id: idDe(USER, "pagina", data), data, texto, palavras: texto.split(/\s+/).length, minutos_escrevendo: 10, no_livro, _n: n });

async function semear() {
  await sync.gravar("temporadas", { id: id(100), numero: 1, inicio: "2027-01-03", fim: "2027-05-01", semanas_leves: [4, 8] });
  for (const p of [pag(1, "2027-01-05", SEGREDO, true), pag(2, "2027-01-08", "Página que não vai para o livro.", false), pag(3, "2027-01-12", "O relojoeiro fechou a loja.", true)]) {
    const { _n, ...linha } = p; void _n;
    await sync.gravar("paginas", linha);
  }
  await sync.gravar("rituais", { id: id(60), tipo: "rodada", chave: "2027-01-03", concluido_em: as("2027-01-09"), notas: { funcionou: "Treinar antes do trabalho.", travou: "Dormir tarde." } });
}

function abrir(rota: string) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <ProvedorCelebrar><ProvedorConfirmar><Telas /></ProvedorConfirmar></ProvedorCelebrar>
    </MemoryRouter>,
  );
}
const fetches: string[] = [];
const logs: string[] = [];

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(as(HOJE, "10:00")) });
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as never;
  (globalThis as any).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  (globalThis as any).IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.scrollTo = (() => {}) as never;
  Element.prototype.scrollIntoView = () => {};
  globalThis.fetch = (async (u: string, o?: { body?: unknown }) => { fetches.push(`${u} ${String(o?.body ?? "")}`); return { ok: true, json: async () => ({ docs: [] }) }; }) as never;
  for (const k of ["log", "info", "warn", "error", "debug"] as const) {
    const orig = console[k].bind(console);
    console[k] = (...a: unknown[]) => { logs.push(a.map(String).join(" ")); orig(...(a as [])); };
  }
  document.documentElement.dataset.reduzir = "sim"; // sem animação no teste: troca direto
  (globalThis as any).indexedDB = new IDBFactory();
  const offline: Remoto = {
    gravar: async () => { throw new TypeError("Failed to fetch"); }, apagar: async () => { throw new TypeError("Failed to fetch"); },
    buscarDesde: async () => { throw new TypeError("Failed to fetch"); }, listarIds: async () => { throw new TypeError("Failed to fetch"); },
  };
  sync = await Sync.abrir(USER, offline, { autoEnviar: false });
  await semear();
  aplicarModoJogo(true);
  aplicarVersoes({ app: "novo", agenda: "nova" });
  await sync.gravar("preferencias", { id: USER, versao_app: "novo", versao_agenda: "nova", nome: "Lucas" });
}, 30_000);
afterAll(() => { vi.useRealTimers(); });
afterEach(() => cleanup());
const noLivro = async (data: string) => ((await sync.obter("paginas", idDe(USER, "pagina", data))) as Record<string, unknown> | undefined)?.no_livro;

describe("Escritos por mim", () => {
  it("abaixo da estante, os dois livros: o dele e o da temporada", async () => {
    const r = abrir("/biblioteca");
    const sec = await r.findByRole("region", { name: "Escritos por mim" }, { timeout: 4000 });
    within(sec).getByRole("button", { name: "Abrir o livro O livro que estou escrevendo" });
    within(sec).getByRole("button", { name: "Abrir o volume Temporada 1" });
    within(sec).getByText("2 páginas marcadas por você");
    within(sec).getByText("Em construção");
  });

  it("abre o livro: só as páginas marcadas, por data; passa por botão e setas; Esc fecha", async () => {
    const r = abrir("/biblioteca");
    { const b = await r.findByRole("button", { name: /^Abrir o livro/ }, { timeout: 4000 }); act(() => b.click()); }
    const livro = await r.findByRole("dialog", { name: "O livro que estou escrevendo" }, { timeout: 3000 });
    await within(livro).findByText("2 páginas"); // folha de rosto: não conta (celular: uma por vez)
    within(livro).getByRole("heading", { name: "O livro que estou escrevendo" });
    act(() => within(livro).getByRole("button", { name: "Próxima página" }).click());
    within(livro).getByText(SEGREDO);
    within(livro).getByText("página 1 de 2"); // o mesmo número impresso na folha
    within(livro).getByText("5 jan 2027");
    act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" })); });
    within(livro).getByText("O relojoeiro fechou a loja.");
    expect(within(livro).queryByText("Página que não vai para o livro.")).toBeNull();
    expect(within(livro).getByRole("button", { name: "Próxima página" })).toHaveProperty("disabled", true);
    act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" })); });
    within(livro).getByText(SEGREDO);
    act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
    expect(r.queryByRole("dialog")).toBeNull();
  });

  it("'Vai para o livro ✓' tira a página do livro e 'Pôr no livro' devolve", async () => {
    const r = abrir("/biblioteca");
    { const b = await r.findByRole("button", { name: /^Abrir o livro/ }, { timeout: 4000 }); act(() => b.click()); }
    const livro = await r.findByRole("dialog", {}, { timeout: 3000 });
    await within(livro).findByText("2 páginas");
    act(() => within(livro).getByRole("button", { name: "Próxima página" }).click());
    const marca = within(livro).getByRole("button", { name: "Vai para o livro ✓" });
    expect(marca.getAttribute("aria-pressed")).toBe("true");
    act(() => marca.click());
    await waitFor(async () => expect(await noLivro("2027-01-05")).toBe(false));
    const por = await within(livro).findByRole("button", { name: "Pôr no livro" });
    act(() => por.click());
    await waitFor(async () => expect(await noLivro("2027-01-05")).toBe(true));
  });

  it("o volume da temporada: números, o que funcionou, o que travou e as primeiras frases", async () => {
    const r = abrir("/biblioteca");
    { const b = await r.findByRole("button", { name: /^Abrir o volume/ }, { timeout: 4000 }); act(() => b.click()); }
    const v = await r.findByRole("dialog", { name: "Temporada 1" }, { timeout: 3000 });
    await within(v).findByText("Em construção");
    const proxima = () => act(() => within(v).getByRole("button", { name: "Próxima página" }).click());
    proxima(); within(v).getByRole("heading", { name: "Em números" }); within(v).getByText("páginas escritas");
    proxima(); within(v).getByText("Treinar antes do trabalho.");
    proxima(); within(v).getByText("Dormir tarde.");
    proxima(); within(v).getByText("A chuva parou antes das seis e ninguém mais soube.");
    expect(within(v).queryByRole("button", { name: /livro/ })).toBeNull(); // o volume não marca páginas
  });

  it("o nome do livro se edita no alto do livro aberto e fica em preferencias.livro_titulo", async () => {
    const r = abrir("/biblioteca");
    { const b = await r.findByRole("button", { name: /^Abrir o livro/ }, { timeout: 4000 }); act(() => b.click()); }
    const livro = await r.findByRole("dialog", {}, { timeout: 3000 });
    act(() => within(livro).getByRole("button", { name: "Mudar o nome" }).click());
    fireEvent.change(within(livro).getByLabelText("Nome do livro"), { target: { value: "  Cartas ao rio " } });
    act(() => within(livro).getByRole("button", { name: "Salvar" }).click());
    within(livro).getByRole("heading", { name: "Cartas ao rio" });
    act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
    await waitFor(async () => expect(((await sync.obter("preferencias", USER)) as Record<string, unknown>).livro_titulo).toBe("Cartas ao rio"));
    await r.findByRole("button", { name: "Abrir o livro Cartas ao rio" }, { timeout: 3000 });
  });

  it("na tela Escrever, 'Pôr no livro' fica junto da página", async () => {
    const r = abrir("/escrever/2027-01-08");
    const por = await r.findByRole("button", { name: "Pôr no livro" }, { timeout: 4000 });
    expect(within(r.getByRole("region", { name: "Medidas da página" })).getByRole("button", { name: "Pôr no livro" })).toBe(por);
    act(() => por.click());
    await waitFor(async () => expect(await noLivro("2027-01-08")).toBe(true));
    await r.findByRole("button", { name: "Vai para o livro ✓" });
    const linha = (await sync.obter("paginas", idDe(USER, "pagina", "2027-01-08"))) as Record<string, unknown>;
    expect(linha.texto).toBe("Página que não vai para o livro."); // o texto não muda
  });

  it("sem página marcada: o convite para a tela Escrever", async () => {
    for (const d of ["2027-01-05", "2027-01-08", "2027-01-12"]) await sync.gravar("paginas", { id: idDe(USER, "pagina", d), no_livro: false });
    const r = abrir("/biblioteca");
    const sec = await r.findByRole("region", { name: "Escritos por mim" }, { timeout: 4000 });
    within(sec).getByText("Escolha uma página do diário para começar o livro.");
    expect(within(sec).getByRole("link", { name: "Ir para Escrever" }).getAttribute("href")).toBe("/escrever");
    act(() => within(sec).getByRole("button", { name: /^Abrir o livro/ }).click());
    const livro = await r.findByRole("dialog", {}, { timeout: 3000 });
    await within(livro).findByRole("heading", { name: "Cartas ao rio" }); // o nome do teste anterior
    expect(within(livro).queryByText(/de \d/)).toBeNull(); // sem página numerada, sem contador
    act(() => within(livro).getByRole("button", { name: "Próxima página" }).click());
    within(livro).getByRole("link", { name: "Ir para Escrever" });
  });

  it("no computador, os dois livros ficam no alto, à direita do título; sem página, leva à tela Escrever", async () => {
    const antes = window.matchMedia;
    window.matchMedia = ((q: string) => ({ matches: q.includes("min-width: 1024px"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as never;
    try {
      const r = abrir("/biblioteca");
      const grupo = await r.findByRole("group", { name: "Escritos por mim" }, { timeout: 4000 });
      expect(grupo.closest(".n-bib-topo")).not.toBeNull();
      expect(r.queryByRole("region", { name: "Escritos por mim" })).toBeNull();
      within(grupo).getByText("Em construção");
      const meu = within(grupo).getByRole("button", { name: /Escolha uma página/ });
      act(() => meu.click());
      await r.findByRole("region", { name: "Medidas da página" }, { timeout: 4000 });
    } finally { window.matchMedia = antes; }
  });

  it("o texto do diário nunca sai do app nem vai para log", () => {
    expect(fetches.some((f) => f.includes("chuva parou"))).toBe(false);
    expect(logs.some((l) => l.includes("chuva parou") || l.includes("relojoeiro"))).toBe(false);
  });
});
