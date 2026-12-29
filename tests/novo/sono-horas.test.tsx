// Sono sempre em horas: na tela nunca aparece nem se digita o Sono em minutos (no banco, minutos).
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { IDBFactory } from "fake-indexeddb";
import { Sync, type Remoto } from "../../src/dados/sync";

const USER = "00000000-0000-4000-8000-0000000000ac";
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
const { horasDoSono, horasEMinutos } = await import("../../src/jogo");
const { passoDoSono } = await import("../../src/telas/EditarRotina");

const id = (n: number) => `23000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const as = (dia: string, h = "12:00") => `${dia}T${h}:00-03:00`;
const HOJE = "2027-01-20", ONTEM = "2027-01-19";
const SONO = id(2);

async function semear() {
  await sync.gravar("temporadas", { id: id(100), numero: 1, inicio: "2027-01-10", fim: "2027-05-01", semanas_leves: [4, 8] });
  await sync.gravar("rotinas", { id: id(1), nome: "Treino", area: "corpo", versao_completa: "40 min", versao_minima: "10 min", conta_para_o_dia: true, ativa: true, criado_em: as("2027-01-01") });
  await sync.gravar("rotinas_versoes", { id: id(11), rotina_id: id(1), vale_de: "2027-01-01", area: "corpo", conta_para_o_dia: true, ativa: true });
  await sync.gravar("rotinas", { id: SONO, nome: "Sono", tipo: "fazer", area: "corpo", unidade: "min", quantidade_completa: 450, quantidade_minima: 360, versao_completa: "7h30 de sono", versao_minima: "6h de sono", conta_para_o_dia: false, ativa: true, criado_em: as("2027-01-01") });
  await sync.gravar("rotinas_versoes", { id: id(12), rotina_id: SONO, vale_de: "2027-01-01", area: "corpo", unidade: "min", quantidade_completa: 450, quantidade_minima: 360, conta_para_o_dia: false, ativa: true });
  for (let d = 2; d <= 19; d++) {
    const dia = `2027-01-${String(d).padStart(2, "0")}`;
    await sync.gravar("rotinas_registro", { id: idDe(USER, "registro", SONO, dia), rotina_id: SONO, data: dia, versao: "minima", quantidade: 435, detalhe: { deitou: "23:15", acordou: "06:30" } });
  }
  await sync.gravar("metas", { id: id(200), ano: 2027, area: "corpo", titulo: "Dormir bem", contagem: "rotina_soma", rotina_id: SONO, alvo: 450 * 365, progresso_manual: 0, ordem: 1, arquivada: false, unidade: null });
  await sync.gravar("preferencias", { id: USER, cartoes_hoje: [SONO, id(1), "foco"], numeros_hoje: ["sono", "focosemana"] });
}

function abrir(rota: string) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <ProvedorCelebrar><ProvedorConfirmar><Telas /></ProvedorConfirmar></ProvedorCelebrar>
    </MemoryRouter>,
  );
}
async function versao(app: "novo" | "antigo") {
  aplicarVersoes({ app, agenda: "nova" });
  await sync.gravar("preferencias", { id: USER, versao_app: app, versao_agenda: "nova" });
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
  aplicarModoJogo(false);
}, 30_000);
afterAll(() => { vi.useRealTimers(); });
afterEach(cleanup);

describe("horas do Sono", () => {
  it("horasDoSono: 0h, 0h45, 7h30, 8h; horasEMinutos (do Foco) não muda", () => {
    expect([0, 45, 450, 480].map(horasDoSono)).toEqual(["0h", "0h45", "7h30", "8h"]);
    expect(horasEMinutos(45)).toBe("45 min");
  });
  it("− e + de 15 min, entre 1h e 12h, e o mínimo nunca passa da meta", () => {
    expect(passoDoSono(450, 360, "meta", 15)).toEqual({ meta: 465, minimo: 360 });
    expect(passoDoSono(450, 360, "minimo", -15)).toEqual({ meta: 450, minimo: 345 });
    expect(passoDoSono(450, 450, "minimo", 15)).toEqual({ meta: 450, minimo: 450 });
    expect(passoDoSono(450, 450, "meta", -15)).toEqual({ meta: 450, minimo: 450 });
    expect(passoDoSono(720, 360, "meta", 15).meta).toBe(720);
    expect(passoDoSono(450, 60, "minimo", -15).minimo).toBe(60);
  });
});

describe("editar o Sono", () => {
  it("sem Unidade; − e + mudam a meta e o mínimo em horas, e os textos se preenchem", async () => {
    await versao("novo");
    const r = abrir("/ajustes/cartoes");
    fireEvent.click(await r.findByRole("button", { name: "Editar Sono" }, { timeout: 4000 }));
    await r.findByText("Editar Sono");
    expect(r.queryByLabelText("Unidade")).toBeNull();
    expect(r.queryByLabelText("Versão completa")).toBeNull();
    fireEvent.click(r.getByRole("button", { name: "Aumentar a meta da noite em 15 minutos" }));
    expect(r.getByLabelText("Meta da noite: 7h45")).toBeInTheDocument();
    for (let i = 0; i < 6; i++) fireEvent.click(r.getByRole("button", { name: "Aumentar o mínimo da noite em 15 minutos" }));
    expect(r.getByLabelText("Mínimo da noite: 7h30")).toBeInTheDocument();
    for (let i = 0; i < 3; i++) fireEvent.click(r.getByRole("button", { name: "Aumentar o mínimo da noite em 15 minutos" }));
    expect(r.getByLabelText("Mínimo da noite: 7h45")).toBeInTheDocument(); // parou na meta
    expect(r.getByRole("button", { name: "Aumentar o mínimo da noite em 15 minutos" })).toBeDisabled();
    expect(r.getByText(/Completa: 7h45 de sono · mínima: 7h45 de sono/)).toBeInTheDocument();
    for (let i = 0; i < 3; i++) fireEvent.click(r.getByRole("button", { name: "Diminuir o mínimo da noite em 15 minutos" }));
    await act(async () => { fireEvent.click(r.getByRole("button", { name: "Salvar rotina" })); await new Promise((x) => setTimeout(x, 200)); });
    expect(await sync.obter("rotinas", SONO)).toMatchObject({ quantidade_completa: 465, quantidade_minima: 420, versao_completa: "7h45 de sono", versao_minima: "7h de sono", unidade: "min" });
    await sync.gravar("rotinas", { id: SONO, quantidade_completa: 450, quantidade_minima: 360, versao_completa: "7h30 de sono", versao_minima: "6h de sono" });
  });

  it("quantidade em minutos com nome Sono passa para o modo Sono", async () => {
    await versao("novo");
    const r = abrir("/ajustes/cartoes");
    fireEvent.click(await r.findByRole("button", { name: /^Quantidade/ }, { timeout: 4000 }));
    fireEvent.change(r.getByLabelText("Unidade"), { target: { value: "min" } });
    fireEvent.change(r.getByLabelText("Nome"), { target: { value: "Sono da tarde" } });
    expect(await r.findByText("Meta da noite")).toBeInTheDocument();
    expect(r.queryByLabelText("Unidade")).toBeNull();
  });
});

// nenhum valor ou meta de Sono em minutos: 435, 450, 360 e "min" junto de sono/noite
const MINUTOS_DE_SONO = /\b(435|450|360|6525|164250)\b|\d+\s*min(utos)?\s*(de sono|por noite)/;

describe("nenhum Sono em minutos na tela", () => {
  for (const [app, rota] of [
    ["novo", "/"], ["antigo", "/"], ["novo", "/ajustes/cartoes"], ["antigo", "/ajustes/cartoes"], ["novo", `/cartoes/${SONO}`],
    ["antigo", `/ajustes/corrigir/${ONTEM}`], ["antigo", "/metas"], ["novo", "/ano"], ["antigo", "/revisao"],
  ] as const) {
    it(`${app} ${rota}`, async () => {
      await versao(app);
      abrir(rota);
      await waitFor(() => expect(document.querySelector("main")).not.toBeNull(), { timeout: 4000 });
      await act(async () => { await new Promise((res) => setTimeout(res, 120)); });
      const t = document.body.textContent ?? "";
      if (rota !== "/revisao") expect(t).toMatch(/\dh/); // o Sono aparece, em horas (a Revisão só soma cartões de quantidade)
      expect(t).not.toMatch(MINUTOS_DE_SONO);
    });
  }

  it("Corrigir ontem mostra 7h15 e soma em horas", async () => {
    await versao("antigo");
    const r = abrir(`/ajustes/corrigir/${ONTEM}`);
    expect(await r.findByText(/7h15 · mínima 6h, completa 7h30/, {}, { timeout: 4000 })).toBeInTheDocument();
    expect(r.getByRole("button", { name: "Somar 0h15 em Sono" })).toBeInTheDocument();
  });

  it("Metas: a soma do Sono aparece em horas", async () => {
    await versao("antigo");
    const r = abrir("/metas");
    expect(await r.findByText(/130h30 de 2\.737h30 · conta as horas de Sono/, {}, { timeout: 4000 })).toBeInTheDocument();
  });

  it("a lua sem noite registrada: 0h e Registre a sua noite.", async () => {
    await versao("novo");
    const r = abrir("/");
    const lua = await r.findByRole("region", { name: "Sono" }, { timeout: 4000 }).catch(() => null);
    const alvo = lua ?? document.body;
    await waitFor(() => expect(alvo.textContent).toContain("Registre a sua noite."), { timeout: 4000 });
    expect(alvo.textContent).toContain("0h");
    expect(alvo.textContent).not.toContain("Noite curta");
  });
});

describe("Ativa no editor", () => {
  it("ao editar, Ativa aparece com a descrição de em uso", async () => {
    await versao("novo");
    const r = abrir("/ajustes/cartoes");
    fireEvent.click(await r.findByRole("button", { name: "Editar Sono" }, { timeout: 4000 }));
    await r.findByText("Editar Sono");
    expect(r.getByText("Em uso. Desligada, sai do Hoje a partir de hoje; os dias anteriores ficam como estão.")).toBeInTheDocument();
  });
});
