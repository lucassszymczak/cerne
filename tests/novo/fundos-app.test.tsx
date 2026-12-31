// Novo Cerne: tema e fundo, e a cena do cartão grande (docs/novo-cerne-fundos.md, seção 5).
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, waitFor, within, fireEvent } from "@testing-library/react";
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
const { aplicarModoJogo } = await import("../../src/app/modoJogo");
const { aplicarVersoes } = await import("../../src/app/versao");
const { aplicarTema } = await import("../../src/app/tema");
const { aplicarFundo } = await import("../../src/app/fundo");
const { esquecerArte } = await import("../../src/novo/fundos");
const { ProvedorCelebrar } = await import("../../src/ui/Celebrar");
const { ProvedorConfirmar } = await import("../../src/ui/Confirmar");

const id = (n: number) => `22000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const as = (dia: string, h = "12:00") => `${dia}T${h}:00-03:00`;
const HOJE = "2027-01-20";

async function semear() {
  await sync.gravar("temporadas", { id: id(100), numero: 1, inicio: "2027-01-10", fim: "2027-05-01", semanas_leves: [4, 8] });
  await sync.gravar("rotinas", { id: id(1), nome: "Treino", area: "corpo", versao_completa: "40 min", versao_minima: "10 min", conta_para_o_dia: true, ativa: true, criado_em: as("2027-01-01") });
  await sync.gravar("rotinas_versoes", { id: id(11), rotina_id: id(1), vale_de: "2027-01-01", area: "corpo", conta_para_o_dia: true, ativa: true });
  await sync.gravar("rotinas_registro", { id: await idDe(USER, "registro", id(1), HOJE), rotina_id: id(1), data: HOJE, versao: "completa" });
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



/** Só o fundo "lago" tem arte entregue (cena.json); os outros estão em produção. */
const pedidos: string[] = [];
function servirArte(com: string[]) {
  pedidos.length = 0;
  globalThis.fetch = (async (u: string) => {
    pedidos.push(String(u));
    const m = /fundos\/(\w+)\/cena\.json/.exec(String(u));
    if (m && com.includes(m[1])) return new Response(JSON.stringify({ modo: "trilha", pontos: [[.2, .8], [.35, .7], [.5, .55], [.65, .4], [.8, .2]], final: { ponto: [.82, .1] } }), { headers: { "content-type": "application/json" } });
    return new Response("nada", { status: 404, headers: { "content-type": "text/html" } });
  }) as typeof fetch;
}
const prefs = async () => (await sync.listar("preferencias")).find((p) => p.id === USER) as Record<string, unknown>;
const imagensDoCeu = (c: HTMLElement) => [...c.querySelectorAll(".n-ceu img")].map((i) => i.getAttribute("src") ?? "");

describe("fundos no Novo Cerne", () => {
  it("fundo sem arte aparece como arte em produção e não pode ser escolhido; a tela usa os campos", async () => {
    esquecerArte(); servirArte([]); aplicarModoJogo(true); aplicarTema("petroleo"); aplicarFundo(null);
    await versao("novo", "antiga");
    const r = abrir("/");
    const mais = await r.findByRole("button", { name: "Versões e mais" });
    act(() => mais.click());
    const folha = await r.findByRole("dialog", { name: "Versão e aparência" }, { timeout: 5000 });
    const mar = await within(folha).findByRole("radio", { name: /Mar calmo/ });
    await waitFor(() => expect(mar).toHaveAttribute("aria-disabled", "true"));
    expect(within(mar).getByText("arte em produção")).toBeInTheDocument();
    act(() => mar.click());
    expect(mar).toHaveAttribute("aria-checked", "false");
    // o fundo do Petróleo (cachoeira) ainda não tem arte: os campos, com a cor do tema
    expect(within(folha).getByRole("radio", { name: /Campos de araucárias/ })).toHaveAttribute("aria-checked", "true");
    expect(imagensDoCeu(r.container).every((s) => s.includes("/floresta/"))).toBe(true);
    expect(document.documentElement.dataset.tema).toBe("petroleo");
  });

  it("fundo escolhido não muda a cor; tema escolhido depois volta ao fundo dele; só o fundo em uso é baixado", async () => {
    esquecerArte(); servirArte(["lago"]); aplicarTema("brasa"); aplicarFundo(null);
    await versao("novo", "antiga");
    const r = abrir("/");
    const mais = await r.findByRole("button", { name: "Versões e mais" });
    act(() => mais.click());
    const folha = await r.findByRole("dialog", { name: "Versão e aparência" }, { timeout: 5000 });
    const lago = within(folha).getByRole("radio", { name: /Lago na serra/ });
    await waitFor(() => expect(lago).not.toHaveAttribute("aria-disabled"));
    act(() => lago.click());
    await waitFor(async () => expect((await prefs()).fundo).toBe("lago"));
    expect(document.documentElement.dataset.tema).toBe("brasa");
    expect(lago).toHaveAttribute("aria-checked", "true");
    await waitFor(() => expect(imagensDoCeu(r.container).some((s) => s.includes("/fundos/lago/"))).toBe(true));
    // o fundo anterior fica embaixo até o novo carregar: nunca aparece preto na troca
    expect(imagensDoCeu(r.container).some((s) => s.includes("/floresta/"))).toBe(true);
    act(() => { fireEvent.load(r.container.querySelector('.n-luzes[data-fundo="lago"] img')!); });
    // depois da passagem, só as imagens do fundo em uso
    await waitFor(() => expect(imagensDoCeu(r.container).every((s) => s.includes("/fundos/lago/"))).toBe(true), { timeout: 2000 });
    expect(pedidos.filter((u) => u.endsWith(".webp"))).toEqual([]); // nada baixado por fetch: só cena.json
    act(() => within(folha).getByRole("radio", { name: "Ametista" }).click());
    await waitFor(async () => expect((await prefs()).fundo).toBeNull());
    expect(document.documentElement.dataset.tema).toBe("ametista");
  });

  it("a cena do lago mostra o passo da rodada; trocar de fundo mantém o passo", async () => {
    esquecerArte(); servirArte(["lago"]); aplicarTema("brasa"); aplicarFundo(null);
    await versao("novo", "antiga");
    const r = abrir("/");
    const campos = await r.findByRole("img", { name: /Campo de araucárias/ });
    const passo = campos.closest("[data-passo]")!.getAttribute("data-passo");
    act(() => aplicarFundo("lago"));
    const trilha = await r.findByRole("img", { name: /Trilha da montanha, \d de 5 luzes acesas/ });
    expect(trilha.getAttribute("data-passo")).toBe(passo);
    expect(trilha.querySelectorAll(".n-passo.on")).toHaveLength(Number(passo));
    expect(r.getByText(/^Rodada \d · rumo ao cume$/)).toBeInTheDocument();
    aplicarFundo(null);
  });

  it("em Ajustes › Aparência, o fundo só aparece no Novo Cerne", async () => {
    esquecerArte(); servirArte([]);
    await versao("antigo", "antiga");
    const r = abrir("/ajustes/aparencia");
    await r.findByRole("heading", { name: "Luz da cena" });
    expect(r.queryByText("Fundo do Novo Cerne")).toBeNull();
    cleanup();
    await versao("novo", "antiga");
    const r2 = abrir("/ajustes/aparencia");
    expect(await r2.findByText("Fundo do Novo Cerne")).toBeInTheDocument();
  });

  it("ao abrir com tema que tem arte, os campos não são pedidos nem aparecem antes", async () => {
    esquecerArte(); servirArte(["bruma"]); aplicarTema("ametista"); aplicarFundo(null);
    await versao("novo", "antiga");
    const r = abrir("/");
    await waitFor(() => expect(imagensDoCeu(r.container).length).toBeGreaterThan(0));
    expect(imagensDoCeu(r.container).every((s) => s.includes("/fundos/bruma/"))).toBe(true);
    expect(r.container.querySelector(".n-luzes")).toHaveClass("direto");
    aplicarTema("brasa");
  });

  it("modo passos: mostra a imagem do dia da rodada", async () => {
    esquecerArte(); aplicarTema("meianoite"); aplicarFundo(null);
    const antes = globalThis.fetch;
    globalThis.fetch = (async (u: any) => String(u).endsWith("cidade/cena.json")
      ? new Response(JSON.stringify({ modo: "passos", proporcao: 3.9, alturaDoFundo: .44 }), { headers: { "content-type": "application/json" } })
      : new Response("", { status: 404 })) as never;
    try {
      await versao("novo", "antiga");
      await sync.gravar("preferencias", { id: USER, tema: "meianoite", fundo: null });
      const r = abrir("/");
      const img = await waitFor(() => { const i = r.container.querySelector<HTMLImageElement>(".n-cena-passos img"); expect(i).toBeTruthy(); return i!; });
      const passo = r.container.querySelector<HTMLElement>("[data-passo]")!.dataset.passo;
      expect(img.src).toMatch(new RegExp(`/fundos/cidade/passo-${passo}\\.webp$`));
      expect(r.container.querySelectorAll(".n-cena-passos .n-passo")).toHaveLength(0);
    } finally { globalThis.fetch = antes; aplicarTema("brasa"); }
  });
});
