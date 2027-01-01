// Abertura da temporada (02/01/2027): a primeira árvore e o Foco da temporada não dependem de abrir o dia
// no próprio domingo. Abrir só na segunda ou na terça ainda pergunta a árvore, gravada no domingo da rodada.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { IDBFactory } from "fake-indexeddb";
import { Sync, type Remoto } from "../src/dados/sync";

const USER = "00000000-0000-4000-8000-0000000000ab";
let sync: Sync;

vi.mock("../src/app/sessao", () => ({
  useSessao: () => ({ sync, sessao: { user: { id: USER, email: "pessoa@teste" } }, carregando: false }),
  useEstadoSync: () => ({ online: false, pendentes: 0, rejeitadas: 0, enviando: false, ultimaSync: "2027-01-03T12:00:00Z" }),
  sair: async () => {},
}));
vi.mock("../src/app/captura", () => ({
  ENDERECO_CAPTURA: "https://exemplo", gerarToken: async () => "", listarTokens: async () => [], revogarToken: async () => {},
}));
vi.mock("../src/floresta/floresta.css", () => ({}));

const { Telas } = await import("../src/App");
const { aplicarModoJogo } = await import("../src/app/modoJogo");
const { ProvedorCelebrar } = await import("../src/ui/Celebrar");
const { ProvedorConfirmar } = await import("../src/ui/Confirmar");

const id = (n: number) => `22000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const as = (dia: string, h = "12:00") => `${dia}T${h}:00-03:00`;
const offline: Remoto = {
  gravar: async () => { throw new TypeError("Failed to fetch"); }, apagar: async () => { throw new TypeError("Failed to fetch"); },
  buscarDesde: async () => { throw new TypeError("Failed to fetch"); }, listarIds: async () => { throw new TypeError("Failed to fetch"); },
};

/** Temporada 1 de 03/01 a 01/05, sem nenhum plantio, com a missão principal do dia já escolhida. */
async function comecar(hoje: string, jogo: boolean) {
  vi.setSystemTime(new Date(as(hoje, "08:00")));
  (globalThis as any).indexedDB = new IDBFactory();
  sync = await Sync.abrir(USER, offline, { autoEnviar: false });
  await sync.gravar("temporadas", { id: id(100), numero: 1, inicio: "2027-01-03", fim: "2027-05-01", semanas_leves: [4, 8] });
  await sync.gravar("missoes", { id: id(31), titulo: "Fechar o relatório", area: "trabalho", status: "aberta", data_planejada: hoje, posicao_top3: 1, origem: "manual" });
  await sync.gravar("preferencias", { id: USER, modo_jogo: jogo });
  aplicarModoJogo(jogo);
}
function abrir() {
  return render(
    <MemoryRouter initialEntries={["/ritual/abertura"]}>
      <ProvedorCelebrar><ProvedorConfirmar><Telas /></ProvedorConfirmar></ProvedorCelebrar>
    </MemoryRouter>,
  );
}
const acesos = (c: HTMLElement) => c.querySelectorAll(".passos > span.feito").length;
const plantios = async () => ((await sync.listar("plantios")) as any[]).map((p) => [p.rodada, p.especie]);

beforeAll(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as never;
  (globalThis as any).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  (globalThis as any).IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.scrollTo = (() => {}) as never;
  Element.prototype.scrollIntoView = () => {};
});
beforeEach(() => { localStorage.clear(); });
afterAll(() => { vi.useRealTimers(); });
afterEach(cleanup);

describe("abertura da temporada sem nenhuma árvore", () => {
  for (const hoje of ["2027-01-03", "2027-01-05"]) {
    it(`aberta em ${hoje.slice(8)}/01: pergunta a árvore, grava no domingo 03/01 e não pergunta de novo`, async () => {
      await comecar(hoje, true);
      const r = abrir();
      await r.findByRole("heading", { name: "Árvore da rodada 1" }, { timeout: 4000 });
      r.getByRole("heading", { name: "Abertura da temporada" });
      r.getByText(/A primeira árvore da temporada\./);
      expect(acesos(r.container)).toBe(1); // árvore: passo 1
      await act(async () => { fireEvent.click(r.getByRole("button", { name: /^Plantar .* hoje$/ })); await new Promise((x) => setTimeout(x, 100)); });
      expect(await plantios()).toEqual([["2027-01-03", "araucaria"]]);
      await r.findByRole("heading", { name: "Foco da temporada" });
      expect(acesos(r.container)).toBe(2); // o foco vem depois: a barra não anda para trás
      cleanup();

      const d = abrir();
      await d.findByRole("heading", { name: "Foco da temporada" }, { timeout: 4000 }); // ainda a primeira abertura
      expect(d.queryByRole("heading", { name: /Árvore da rodada/ })).toBeNull();
      expect(acesos(d.container)).toBe(1);
    });
  }

  it("com o jogo desligado, não pergunta: na terça, a araucária nasce sozinha no domingo 03/01", async () => {
    await comecar("2027-01-05", false);
    const r = abrir();
    await r.findByRole("heading", { name: "Foco da temporada" }, { timeout: 4000 });
    r.getByRole("heading", { name: "Abertura da temporada" });
    expect(r.queryByRole("heading", { name: /Árvore da rodada/ })).toBeNull();
    fireEvent.click(r.getByRole("button", { name: "Agora não" }));
    await act(async () => { fireEvent.click(await r.findByRole("button", { name: "Concluir abertura" })); await new Promise((x) => setTimeout(x, 100)); });
    expect(await plantios()).toEqual([["2027-01-03", "araucaria"]]);
  });

  it("depois da primeira abertura, numa segunda-feira com a árvore plantada: abertura comum, sem árvore nem foco", async () => {
    await comecar("2027-01-05", true);
    await sync.gravar("plantios", { id: id(200), temporada_id: id(100), rodada: "2027-01-03", especie: "ipe-amarelo", variacao: 1 });
    await sync.gravar("rituais", { id: id(300), tipo: "abertura", chave: "2027-01-04", concluido_em: as("2027-01-04", "07:00") });
    const r = abrir();
    await r.findByRole("heading", { name: "Abertura" }, { timeout: 4000 });
    expect(r.queryByRole("heading", { name: /Árvore da rodada|Foco da temporada/ })).toBeNull();
    await waitFor(() => expect(r.container.querySelectorAll(".passos > span").length).toBe(2));
  });
});
