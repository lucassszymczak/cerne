// Novo Cerne, teste 8: a troca de versão vale na hora, fica no aparelho e chega ao
// outro; os 4 pares abrem; a casca nova não mostra nada do jogo com ele desligado.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { IDBFactory } from "fake-indexeddb";
import { Sync, type Remoto } from "../../src/dados/sync";

const USER = "00000000-0000-4000-8000-0000000000ab";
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
const { aplicarModoJogo } = await import("../../src/app/modoJogo");
const { aplicarVersoes, FRASE_VERSOES } = await import("../../src/app/versao");
const { ProvedorCelebrar } = await import("../../src/ui/Celebrar");
const { ProvedorConfirmar } = await import("../../src/ui/Confirmar");

const PROIBIDAS = /\bXP\b|\bouro\b|n[íi]vel|\bnv\b|\brodadas?\b|vencid|coringa|\bba[úu]s?\b|\bpasse\b|cupo[mn]|floresta|\bloja\b/i;
const id = (n: number) => `20000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const as = (dia: string, h = "12:00") => `${dia}T${h}:00-03:00`;
const HOJE = "2027-01-20";

async function semear() {
  await sync.gravar("temporadas", { id: id(100), numero: 1, inicio: "2027-01-10", fim: "2027-05-01", semanas_leves: [4, 8] });
  await sync.gravar("rotinas", { id: id(1), nome: "Treino", area: "corpo", versao_completa: "40 min", versao_minima: "10 min", conta_para_o_dia: true, ativa: true, criado_em: as("2027-01-01") });
  await sync.gravar("rotinas_versoes", { id: id(11), rotina_id: id(1), vale_de: "2027-01-01", area: "corpo", conta_para_o_dia: true, ativa: true });
  await sync.gravar("rotinas_registro", { id: id(21), rotina_id: id(1), data: HOJE, versao: "completa" });
  await sync.gravar("missoes", { id: id(31), titulo: "Fechar o relatório", area: "trabalho", status: "aberta", data_planejada: HOJE, posicao_top3: 1, origem: "manual" });
  await sync.gravar("missoes", { id: id(32), titulo: "Ideia solta", status: "entrada", origem: "manual" });
}

function abrir(rota: string) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <ProvedorCelebrar><ProvedorConfirmar><Telas /></ProvedorConfirmar></ProvedorCelebrar>
    </MemoryRouter>,
  );
}
const casca = () => (document.querySelector(".novo .n-app") ? "novo" : document.querySelector(".app") ? "antigo" : null);
/** Escolhe a versão como o botão faz: no aparelho e em preferencias. */
async function versao(app: "novo" | "antigo", agenda: "nova" | "antiga") {
  aplicarVersoes({ app, agenda });
  await sync.gravar("preferencias", { id: USER, versao_app: app, versao_agenda: agenda });
}
const prefs = async () => ((await sync.listar("preferencias")).find((p) => p.id === USER) ?? {}) as Record<string, unknown>;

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

describe("troca de versão", () => {
  it("o padrão é o Antigo; Ajustes tem a linha Versão do Cerne", async () => {
    await versao("antigo", "antiga");
    const r = abrir("/ajustes");
    await r.findByText("Versão do Cerne");
    expect(casca()).toBe("antigo");
    expect(r.getByText(FRASE_VERSOES)).toBeInTheDocument();
    expect(r.getByRole("radio", { name: "Antigo Cerne" })).toHaveAttribute("aria-checked", "true");
  });

  it("tocar em Novo Cerne vale na hora, fica no aparelho e vai para preferencias", async () => {
    await versao("antigo", "antiga");
    const r = abrir("/ajustes");
    await r.findByText("Versão do Cerne");
    act(() => r.getByRole("radio", { name: "Novo Cerne" }).click());
    await waitFor(() => expect(casca()).toBe("novo"));
    // a mesma tela continua aberta, agora dentro da casca nova, com o botão de voltar
    expect(await r.findByText("Versão do Cerne")).toBeInTheDocument();
    expect(await r.findByRole("button", { name: "Voltar" })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("cerne.versao")!)).toEqual({ app: "novo", agenda: "antiga" });
    await waitFor(async () => expect((await prefs()).versao_app).toBe("novo"));
    act(() => r.getByRole("radio", { name: "Antigo Cerne" }).click());
    await waitFor(() => expect(casca()).toBe("antigo"));
    await waitFor(async () => expect((await prefs()).versao_app).toBe("antigo"));
  });

  it("a escolha feita no outro aparelho chega por preferencias", async () => {
    await versao("antigo", "antiga");
    abrir("/");
    await waitFor(() => expect(casca()).toBe("antigo"));
    await act(async () => { await sync.gravar("preferencias", { id: USER, versao_app: "novo", versao_agenda: "nova" }); });
    await waitFor(() => expect(casca()).toBe("novo"));
    await act(async () => { await sync.gravar("preferencias", { id: USER, versao_app: "antigo", versao_agenda: "antiga" }); });
    await waitFor(() => expect(casca()).toBe("antigo"));
  });

  for (const app of ["novo", "antigo"] as const) for (const agenda of ["nova", "antiga"] as const) {
    it(`o par ${app} + agenda ${agenda} abre o Hoje e a Agenda`, async () => {
      await versao(app, agenda);
      for (const rota of ["/", "/agenda"]) {
        abrir(rota);
        await waitFor(() => expect(casca()).toBe(app));
        await waitFor(() => expect(document.querySelector("main")).not.toBeNull(), { timeout: 4000 });
        cleanup();
      }
    });
  }
});

describe("casca nova", () => {
  it("Hoje: abas, data, frase do anel e o anel com texto", async () => {
    aplicarModoJogo(true);
    await versao("novo", "antiga");
    const r = abrir("/");
    const anel = await r.findByRole("img", { name: /% do dia concluído/ });
    // Treino feito; Foco (cartão padrão) e a missão do Top 3 em aberto: 1 de 3
    expect(anel).toHaveAccessibleName("33% do dia concluído");
    expect(r.getByRole("heading", { level: 1 })).toHaveTextContent(/^Em movimento\.$/);
    expect(r.getByText(/^Faltam 2 de \d+ no seu dia$/)).toBeInTheDocument();
    for (const nome of ["Hoje", "Agenda", "Vida", "2027"]) expect(r.getByRole("link", { name: nome })).toBeInTheDocument();
    expect(r.getByRole("link", { name: "Hoje" })).toHaveAttribute("aria-current", "page");
    expect(r.getByRole("link", { name: "1 para triar" })).toHaveAttribute("href", "/missoes?ver=entrada");
  });

  it("o … mostra as versões e, com o jogo ligado, Temporada e Loja", async () => {
    aplicarModoJogo(true);
    await versao("novo", "antiga");
    const r = abrir("/");
    const mais = await r.findByRole("button", { name: "Versões e mais" }, { timeout: 4000 });
    act(() => mais.click());
    const folha = await r.findByRole("dialog", { name: "Versão e aparência" });
    for (const t of ["Novo Cerne", "Antigo Cerne", "Agenda nova", "Agenda antiga", "Missões", "Foco", "Escrever", "Mural", "Temporada", "Loja", "Ajustes", FRASE_VERSOES])
      expect(folha.textContent).toContain(t);
  });

  for (const rota of ["/", "/agenda", "/vida", "/ano", "/ajustes", "/missoes?ver=entrada"]) {
    it(`com o jogo desligado, ${rota} na casca nova não mostra nada do jogo`, async () => {
      aplicarModoJogo(false);
      await versao("novo", "antiga");
      abrir(rota);
      await waitFor(() => expect(document.querySelector(".novo main")).not.toBeNull(), { timeout: 4000 });
      await act(async () => { await new Promise((res) => setTimeout(res, 50)); });
      const t = (document.body.textContent ?? "").replace(/Desligado: XP, ouro, rodadas e floresta ficam escondidos\. A temporada continua contando\./, "")
        .replace("Esta tela é do modo jogo, que está desligado.", "");
      expect(t).not.toMatch(PROIBIDAS);
    });
  }

  it("com o jogo desligado, o … não tem Temporada nem Loja", async () => {
    aplicarModoJogo(false);
    await versao("novo", "antiga");
    const r = abrir("/");
    const mais = await r.findByRole("button", { name: "Versões e mais" }, { timeout: 4000 });
    act(() => mais.click());
    const folha = await r.findByRole("dialog", { name: "Versão e aparência" });
    expect(folha.textContent).not.toMatch(PROIBIDAS);
    expect(folha.textContent).not.toContain("Temporada");
  });
});
