// Novo Cerne, Etapa 3: a tela Escrever com a máquina, as Opções e o cartão no Hoje.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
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
vi.mock("../../src/app/avisos", async (orig) => ({ ...(await orig<object>()), estadoDoAparelho: async () => estadoAparelho }));
let estadoAparelho = "desligado";

const { Telas } = await import("../../src/App");
const { idDe } = await import("../../src/app/ids");
const { aplicarModoJogo } = await import("../../src/app/modoJogo");
const { aplicarVersoes } = await import("../../src/app/versao");
const { ProvedorCelebrar } = await import("../../src/ui/Celebrar");
const { ProvedorConfirmar } = await import("../../src/ui/Confirmar");

const as = (dia: string, h = "12:00") => `${dia}T${h}:00-03:00`;
const HOJE = "2027-01-20";

function abrir(rota: string) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <ProvedorCelebrar><ProvedorConfirmar><Telas /></ProvedorConfirmar></ProvedorCelebrar>
    </MemoryRouter>,
  );
}

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(as(HOJE, "10:00")) });
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as never;
  (globalThis as any).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  (globalThis as any).IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.scrollTo = (() => {}) as never;
  Element.prototype.scrollIntoView = () => {};
  HTMLCanvasElement.prototype.getContext = (() => null) as never;
  (globalThis as any).indexedDB = new IDBFactory();
  const offline: Remoto = {
    gravar: async () => { throw new TypeError("Failed to fetch"); }, apagar: async () => { throw new TypeError("Failed to fetch"); },
    buscarDesde: async () => { throw new TypeError("Failed to fetch"); }, listarIds: async () => { throw new TypeError("Failed to fetch"); },
  };
  sync = await Sync.abrir(USER, offline, { autoEnviar: false });
  await sync.gravar("temporadas", { id: idDe(USER, "t1"), numero: 1, inicio: "2027-01-10", fim: "2027-05-01", semanas_leves: [4, 8] });
  aplicarModoJogo(true);
  aplicarVersoes({ app: "novo", agenda: "nova" });
  await sync.gravar("preferencias", { id: USER, versao_app: "novo", versao_agenda: "nova",
    escrever_efeitos: { som: true, sino: true, batida: true, cursor: true, textura: true, telaCheia: false } });
  await sync.gravar("paginas", { id: idDe(USER, "pagina", "2027-01-19"), data: "2027-01-19", texto: "Ontem escrevi no Antigo.", palavras: 4, minutos_escrevendo: 3 });
}, 30_000);
afterAll(() => { vi.useRealTimers(); });
afterEach(cleanup);

const prefs = async () => (await sync.listar("preferencias"))[0] as unknown as { escrever_efeitos: Record<string, unknown> };
const pagina = async (d: string) => (await sync.listar("paginas")).find((p) => p.data === d) as { texto: string; palavras: number } | undefined;

describe("Escrever no Novo Cerne", () => {
  it("abre a máquina, com o campo nomeado, o som à vista e as medidas", async () => {
    const r = abrir("/escrever");
    const campo = await r.findByLabelText("Escrever a página de hoje", {}, { timeout: 5000 });
    expect(campo.tagName).toBe("TEXTAREA");
    expect(r.container.querySelector(".nm-maqF")?.getAttribute("aria-hidden")).toBe("true");
    expect(r.getByRole("button", { name: "Som ligado" })).toBeInTheDocument();
    expect(r.getByRole("button", { name: "Opções" })).toBeInTheDocument();
    expect(r.getByRole("region", { name: "Medidas da página" }).textContent).toContain("de 300 palavras");
    expect(r.getByRole("button", { name: "Fechar a página" })).toBeInTheDocument();
    // a página é a mesma do Antigo: o texto escrito aqui vai para paginas
    fireEvent.change(campo, { target: { value: "Olá, ação e coração. São 10 horas!" } });
    fireEvent.input(campo);
    await waitFor(() => expect(r.getByRole("region", { name: "Medidas da página" }).textContent).toContain("7de 300 palavras"));
    expect(r.container.querySelector(".nm-txt")?.textContent).toContain("Olá, ação e coração. São 10 horas!");
    act(() => r.unmount()); // sair salva
    await waitFor(async () => expect((await pagina(HOJE))?.texto).toBe("Olá, ação e coração. São 10 horas!"));
    expect((await pagina(HOJE))?.palavras).toBe(7);
  });

  it("Opções: troca na hora e grava sem apagar as outras chaves", async () => {
    const r = abrir("/escrever");
    const op = await r.findByRole("button", { name: "Opções" }, { timeout: 5000 });
    act(() => op.click());
    const folha = await r.findByRole("dialog", { name: "Opções" });
    expect(within(folha).getByRole("radiogroup", { name: "Cena" })).toBeInTheDocument();
    act(() => within(folha).getByRole("radio", { name: "Kraft" }).click());
    await waitFor(async () => expect((await prefs()).escrever_efeitos.novo).toEqual({ papel: "kraft" }));
    act(() => within(folha).getByRole("radio", { name: "Plex Mono" }).click());
    await waitFor(async () => expect((await prefs()).escrever_efeitos.novo).toEqual({ papel: "kraft", letra: "plex" }));
    expect(within(folha).getByRole("radio", { name: "Plex Mono" })).toHaveAttribute("aria-checked", "true");
    const e = (await prefs()).escrever_efeitos;
    expect(e).toMatchObject({ som: true, sino: true, batida: true, cursor: true, textura: true, telaCheia: false });
    // o som liga e desliga no mesmo interruptor do Antigo, mantendo as opções do Novo
    act(() => within(folha).getByRole("button", { name: "Fechar" }).click());
    act(() => r.getByRole("button", { name: "Som ligado" }).click());
    await waitFor(async () => expect((await prefs()).escrever_efeitos).toMatchObject({ som: false, novo: { papel: "kraft", letra: "plex" } }));
    expect(r.getByRole("button", { name: "Som desligado" })).toBeInTheDocument();
  });

  it("páginas anteriores ficam nas Opções, e abrem só para leitura", async () => {
    const r = abrir("/escrever");
    const op = await r.findByRole("button", { name: "Opções" }, { timeout: 5000 });
    act(() => op.click());
    const lista = await r.findByRole("navigation", { name: "Páginas anteriores" });
    expect(lista.textContent).toContain("4 palavras");
    cleanup();
    const r2 = abrir("/escrever/2027-01-19");
    await r2.findByRole("heading", { name: /Página de/ }, { timeout: 5000 });
    expect(r2.container.querySelector(".nm-txt")?.textContent).toContain("Ontem escrevi no Antigo.");
    expect(r2.queryByRole("textbox")).toBeNull();
  });

  it("o cartão Escrever no Hoje mostra as palavras de hoje e o atalho", async () => {
    const r = abrir("/");
    const cartao = await r.findByRole("region", { name: "Escrever" }, { timeout: 5000 });
    expect(cartao.textContent).toContain("de 300 palavras");
    expect(within(cartao).getByRole("link", { name: /a página/ })).toHaveAttribute("href", "/escrever");
  });
});
