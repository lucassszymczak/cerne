// Novo Cerne: o Hoje novo (objetos, dia difícil, hábitos e Top 3).
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, waitFor } from "@testing-library/react";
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

const { Telas } = await import("../../src/App");
const { idDe } = await import("../../src/app/ids");
const { aplicarModoJogo } = await import("../../src/app/modoJogo");
const { aplicarVersoes } = await import("../../src/app/versao");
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


const reg = async (rotina: number) => (await sync.listar("rotinas_registro")).find((g) => g.rotina_id === id(rotina) && g.data === HOJE);

describe("Hoje novo", () => {
  it("só o tênis aparece quando não há cartões de água e sono; Oração vai para Hábitos", async () => {
    aplicarModoJogo(true);
    await versao("novo", "antiga");
    await act(async () => {
      await sync.gravar("rotinas", { id: id(2), nome: "Oração", area: "fe", versao_completa: "Oração da manhã", versao_minima: "5 min", conta_para_o_dia: true, ativa: true, criado_em: as("2027-01-02") });
      await sync.gravar("rotinas_versoes", { id: id(12), rotina_id: id(2), vale_de: "2027-01-01", area: "fe", conta_para_o_dia: true, ativa: true });
    });
    const r = abrir("/");
    await r.findByRole("heading", { name: "Treino" });
    expect(r.queryByRole("heading", { name: "Água" })).toBeNull();
    expect(r.queryByRole("heading", { name: "Sono" })).toBeNull();
    const hab = await r.findByRole("button", { name: "Marcar Oração" });
    expect(r.getByText("Oração da manhã")).toBeInTheDocument();
    act(() => hab.click());
    await waitFor(async () => expect((await reg(2))?.versao).toBe("completa"));
    const des = await r.findByRole("button", { name: "Desmarcar Oração" }, { timeout: 4000 });
    act(() => des.click());
    await waitFor(async () => expect(await reg(2)).toBeUndefined());
  });

  it("tocar no trilho conclui o treino e tocar de novo desfaz", async () => {
    await versao("novo", "antiga");
    const r = abrir("/");
    const trilho = await r.findByRole("button", { name: /Feito|Deslize/ });
    expect(trilho).toHaveAttribute("aria-pressed", "true"); // o registro de hoje já existe
    act(() => trilho.click());
    await waitFor(async () => expect(await reg(1)).toBeUndefined());
    await waitFor(() => expect(trilho).toHaveAttribute("aria-pressed", "false"));
    act(() => trilho.click());
    await waitFor(async () => expect((await reg(1))?.versao).toBe("completa"));
  });

  it("dia difícil grava hoje, troca os textos para a mínima, avisa e desfaz", async () => {
    await versao("novo", "antiga");
    const r = abrir("/");
    const dif = await r.findByRole("button", { name: "Dia difícil?" });
    act(() => dif.click());
    await r.findByText("Hoje vale a versão mínima. Ela conta igual para o dia.");
    await waitFor(async () => expect(((await sync.listar("preferencias")).find((p) => p.id === USER) as Record<string, unknown>).dia_dificil).toBe(HOJE));
    expect(await r.findByText("10 min")).toBeInTheDocument(); // texto mínimo do treino
    expect(r.getByRole("button", { name: "Versão mínima" })).toHaveAttribute("aria-pressed", "true");
    act(() => r.getByRole("button", { name: "Versão mínima" }).click());
    await waitFor(async () => expect(((await sync.listar("preferencias")).find((p) => p.id === USER) as Record<string, unknown>).dia_dificil).toBeNull());
  });

  it("Top 3: concluir a missão e lugares vazios levam à escolha", async () => {
    await versao("novo", "antiga");
    const r = abrir("/");
    const b = await r.findByRole("button", { name: "Concluir Fechar o relatório" });
    expect(r.getByText("principal")).toBeInTheDocument();
    expect(r.getAllByRole("link", { name: /Escolher missão/ })).toHaveLength(2);
    act(() => b.click());
    await waitFor(async () => expect((await sync.listar("missoes")).find((m) => m.id === id(31))?.status).toBe("feita"));
  });

  it("nota de vida: 0/8 sem avaliação; com o mês completo, a média × 10", async () => {
    await versao("novo", "antiga");
    const r = abrir("/");
    expect(await r.findByRole("link", { name: /0 de 8 áreas avaliadas/ })).toBeInTheDocument();
    cleanup();
    const areas = ["trabalho", "conhecimento", "financas", "corpo", "marido", "pai", "fe", "lazer"];
    await act(async () => { for (const [i, a] of areas.entries()) await sync.gravar("avaliacoes_vida", { id: id(500 + i), mes: "2027-01-01", area: a, nota: i % 2 ? 8 : 6 }); });
    const r2 = abrir("/");
    expect(await r2.findByRole("link", { name: "Nota de vida 70. Abrir a Vida" })).toBeInTheDocument();
  });
});
