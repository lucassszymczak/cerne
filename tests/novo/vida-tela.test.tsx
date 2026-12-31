// Novo Cerne, Etapa 2: agenda nova (editor, lembrar_em, frase, arrastar, as duas agendas).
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
const { AREAS } = await import("../../src/jogo");

// Novo Cerne, Etapa 3: telas Vida e Meu 2027, e a Agenda de hoje com compromissos sobrepostos.
const id = (n: number) => `22000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const as = (dia: string, h = "12:00") => `${dia}T${h}:00-03:00`;
const HOJE = "2027-01-20", JAN = "2027-01-01", DEZ = "2026-12-01";
const DEZ_NOTAS = [7, 7, 5, 6, 8, 8, 6, 7];

async function semear() {
  await sync.gravar("temporadas", { id: id(100), numero: 1, inicio: "2027-01-10", fim: "2027-05-01", semanas_leves: [4, 8] });
  await sync.gravar("rotinas", { id: id(1), nome: "Treino", area: "corpo", versao_completa: "40 min", versao_minima: "10 min", conta_para_o_dia: true, ativa: true, criado_em: as("2027-01-01") });
  await sync.gravar("rotinas_versoes", { id: id(11), rotina_id: id(1), vale_de: "2027-01-01", area: "corpo", conta_para_o_dia: true, ativa: true });
  for (const d of ["2027-01-02", "2027-01-05", HOJE])
    await sync.gravar("rotinas_registro", { id: idDe(USER, "registro", id(1), d), rotina_id: id(1), data: d, versao: "completa" });
  await sync.gravar("metas", { id: id(200), ano: 2027, area: "corpo", titulo: "Treinar em 30 dias", contagem: "rotina_dias", rotina_id: id(1), alvo: 30, progresso_manual: 0, ordem: 1, arquivada: false, unidade: null });
  await sync.gravar("metas", { id: id(201), ano: 2027, area: "conhecimento", titulo: "Ler 24 livros", contagem: "manual", alvo: 24, progresso_manual: 0, ordem: 2, arquivada: false, rotina_id: null, unidade: "livros" });
  await sync.gravar("metas", { id: id(202), ano: 2027, area: "financas", titulo: "Guardar R$ 24.000", contagem: "dinheiro", alvo: 24000, progresso_manual: 0, ordem: 3, arquivada: false, rotina_id: null, unidade: null });
  await sync.gravar("dinheiro_meses", { id: id(300), mes: "2027-01-01", guardado: 1800 });
  for (const [i, a] of AREAS.entries()) await sync.gravar("avaliacoes_vida", { id: idDe(USER, "vida", DEZ, a), mes: DEZ, area: a, nota: DEZ_NOTAS[i] });
  for (const [a, n] of [["trabalho", 8], ["conhecimento", 7], ["financas", 6]] as const)
    await sync.gravar("avaliacoes_vida", { id: idDe(USER, "vida", JAN, a), mes: JAN, area: a, nota: n });
}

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
  (globalThis as any).indexedDB = new IDBFactory();
  const offline: Remoto = {
    gravar: async () => { throw new TypeError("Failed to fetch"); }, apagar: async () => { throw new TypeError("Failed to fetch"); },
    buscarDesde: async () => { throw new TypeError("Failed to fetch"); }, listarIds: async () => { throw new TypeError("Failed to fetch"); },
  };
  sync = await Sync.abrir(USER, offline, { autoEnviar: false });
  await semear();
  aplicarModoJogo(true);
  aplicarVersoes({ app: "novo", agenda: "nova" });
  await sync.gravar("preferencias", { id: USER, versao_app: "novo", versao_agenda: "nova" });
}, 30_000);
afterAll(() => { vi.useRealTimers(); });
afterEach(cleanup);

const nota = async (mes: string, area: string) => (await sync.listar("avaliacoes_vida")).find((x) => x.mes === mes && x.area === area)?.nota;

describe("Vida", () => {
  it("abre com 3/8, o tracejado do mês anterior e a mudança de cada área", async () => {
    const r = abrir("/vida");
    await r.findByRole("heading", { name: "Como está cada área?" }, { timeout: 4000 });
    const lista = await r.findByRole("region", { name: "Notas de 1 a 10" });
    expect(lista.textContent).toContain("3 de 8");
    expect(lista.textContent).toContain("subiu 1"); // trabalho 7 → 8
    expect(lista.textContent).toContain("igual à última"); // conhecimento
    expect(lista.textContent).toContain("última: 6"); // corpo, sem nota agora
    expect(r.getAllByText("3/8")).toHaveLength(2); // no alto (72) e no centro da roda
    expect(r.getByText("áreas avaliadas")).toBeInTheDocument();
    expect(r.getByText("Faltam 5 para fechar a avaliação do mês.")).toBeInTheDocument();
    expect(r.getAllByRole("slider")).toHaveLength(8);
  });

  it("+ e − salvam na hora; sem nota, começam no meio", async () => {
    const r = abrir("/vida");
    const mais = await r.findByRole("button", { name: "Aumentar Corpo" }, { timeout: 4000 });
    act(() => mais.click());
    await waitFor(async () => expect(await nota(JAN, "corpo")).toBe(5));
    await r.findByLabelText("Corpo: 5");
    act(() => r.getByRole("button", { name: "Aumentar Corpo" }).click());
    await waitFor(async () => expect(await nota(JAN, "corpo")).toBe(6));
    act(() => r.getByRole("button", { name: "Diminuir Trabalho" }).click());
    await waitFor(async () => expect(await nota(JAN, "trabalho")).toBe(7));
    const ids = (await sync.listar("avaliacoes_vida")).filter((x) => x.mes === JAN && x.area === "corpo").map((x) => x.id);
    expect(ids).toEqual([idDe(USER, "vida", JAN, "corpo")]);
  });

  describe("toque na roda", () => {
    // a roda ocupa 400×400 a partir de (0, 0); Marido fica a 202,5° do topo
    const roda = async (r: ReturnType<typeof abrir>) => {
      await r.findByRole("slider", { name: "Marido" }, { timeout: 4000 });
      const svg = document.querySelector("svg.n-roda-viva") as SVGSVGElement;
      svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 400, right: 400, bottom: 400, x: 0, y: 0, toJSON() {} }) as DOMRect;
      return svg;
    };
    const noMarido = (d: number) => { const a = (202.5 * Math.PI) / 180; return { clientX: 200 + Math.sin(a) * d, clientY: 200 - Math.cos(a) * d }; };
    const espera = () => act(async () => { await new Promise((x) => setTimeout(x, 150)); });

    it("canto e centro não gravam nota", async () => {
      const r = abrir("/vida");
      const svg = await roda(r);
      for (const pt of [{ clientX: 4, clientY: 4 }, { clientX: 396, clientY: 396 }, { clientX: 200, clientY: 200 }]) {
        fireEvent.pointerDown(svg, { ...pt, button: 0, pointerId: 1 });
        fireEvent.pointerUp(svg, { ...pt, button: 0, pointerId: 1 });
      }
      await espera();
      expect(await nota(JAN, "marido")).toBeUndefined();
    });

    it("o dedo rolando a página (pointercancel) não grava nota", async () => {
      const r = abrir("/vida");
      const svg = await roda(r);
      fireEvent.pointerDown(svg, { ...noMarido(100), button: 0, pointerId: 1 });
      fireEvent.pointerCancel(svg, { ...noMarido(100), pointerId: 1 });
      fireEvent.pointerUp(svg, { ...noMarido(100), button: 0, pointerId: 1 });
      await espera();
      expect(await nota(JAN, "marido")).toBeUndefined();
    });

    it("tocar sobre a fatia grava a nota", async () => {
      const r = abrir("/vida");
      const svg = await roda(r);
      fireEvent.pointerDown(svg, { ...noMarido(122), button: 0, pointerId: 1 });
      fireEvent.pointerUp(svg, { ...noMarido(122), button: 0, pointerId: 1 });
      await waitFor(async () => expect(await nota(JAN, "marido")).toBe(10));
    });
  });

  it("a fatia é um slider com setas", async () => {
    const r = abrir("/vida");
    const fatia = await r.findByRole("slider", { name: "Conhecimento" }, { timeout: 4000 });
    expect(fatia).toHaveAttribute("aria-valuenow", "7");
    fireEvent.keyDown(fatia, { key: "ArrowUp" });
    await waitFor(async () => expect(await nota(JAN, "conhecimento")).toBe(8));
    await waitFor(() => expect(r.getByRole("slider", { name: "Conhecimento" })).toHaveAttribute("aria-valuenow", "8"));
    fireEvent.keyDown(r.getByRole("slider", { name: "Conhecimento" }), { key: "End" });
    await waitFor(async () => expect(await nota(JAN, "conhecimento")).toBe(10));
    await waitFor(() => expect(r.getByRole("slider", { name: "Conhecimento" })).toHaveAttribute("aria-valuenow", "10"));
    fireEvent.keyDown(r.getByRole("slider", { name: "Conhecimento" }), { key: "ArrowDown" });
    await waitFor(async () => expect(await nota(JAN, "conhecimento")).toBe(9));
  });

  it("o mês anterior é só para ver: nada muda nele", async () => {
    const r = abrir("/vida");
    const ant = await r.findByRole("button", { name: "Mês anterior" }, { timeout: 4000 });
    act(() => ant.click());
    await r.findByRole("heading", { name: "Minha vida em dezembro" });
    expect(r.getByText(/só para ver/)).toBeInTheDocument();
    expect(r.getByRole("button", { name: "Aumentar Fé" })).toBeDisabled();
    fireEvent.keyDown(r.getByRole("slider", { name: "Fé" }), { key: "ArrowUp" });
    await act(async () => { await new Promise((res) => setTimeout(res, 50)); });
    expect(await nota(DEZ, "fe")).toBe(6);
    expect(r.getByText("Nota de vida em dezembro: 68.")).toBeInTheDocument();
  });

  it("com o mês completo: a nota de vida e a área que mais caiu, com Criar missão", async () => {
    for (const [a, n] of [["corpo", 6], ["marido", 8], ["pai", 6], ["fe", 6], ["lazer", 7], ["conhecimento", 7], ["trabalho", 8]] as const)
      await sync.gravar("avaliacoes_vida", { id: idDe(USER, "vida", JAN, a), mes: JAN, area: a, nota: n });
    const r = abrir("/vida");
    await r.findByText("nota de vida", {}, { timeout: 4000 });
    expect(r.getAllByText("68")).toHaveLength(2);
    expect(r.getByText("nota de vida · janeiro")).toBeInTheDocument(); // 8+7+6+6+8+6+6+7 = 54 ÷ 8 × 10 = 67,5 → 68
    expect(r.getByText(/caiu 2 desde a última avaliação/).textContent).toContain("Pai");
    act(() => r.getByRole("button", { name: "Criar missão" }).click());
    fireEvent.change(r.getByLabelText("Missão em Pai"), { target: { value: "Passeio no parque" } });
    act(() => r.getByRole("button", { name: "Criar" }).click());
    await waitFor(async () => expect((await sync.listar("missoes")).find((m) => m.titulo === "Passeio no parque"))
      .toMatchObject({ area: "pai", status: "aberta", data_planejada: "2027-01-21" }));
  });
});

describe("Meu 2027", () => {
  it("título com o ritmo, metas com no ritmo / um pouco atrás, consistência, dinheiro e revisão", async () => {
    const r = abrir("/ano");
    // risco de 20/01 = 20/365 = 5,5%: Treinar (3 de 30 = 10%) no ritmo; Ler (0%) atrás; Guardar (1.800 de 24.000 = 7,5%) no ritmo
    await r.findByRole("heading", { name: "2 de 3 metas no ritmo." }, { timeout: 4000 });
    const metas = await r.findByRole("region", { name: "Metas do ano" }, { timeout: 4000 });
    expect(metas.textContent).toContain("3 de 30 dias · no ritmo");
    expect(metas.textContent).toContain("0 de 24 livros · um pouco atrás");
    expect(r.getByRole("region", { name: "Consistência de janeiro" }).querySelector("li")?.getAttribute("aria-label")).toMatch(/^Treino: \d+%/);
    expect(r.getByText("R$ 1.800 guardados")).toBeInTheDocument();
    expect(r.getByRole("link", { name: /Abrir Dinheiro/ })).toHaveAttribute("href", "/dinheiro");
    const rev = r.getByRole("region", { name: "Revisão do mês" });
    expect(rev.textContent).toContain("abre em 30/01");
    expect(rev.textContent).toContain("O que deu certo?");
  });
});

describe("Agenda de hoje no computador", () => {
  it("sobrepostos dividem a altura, cada um com o nome; a linha de agora fica atrás", async () => {
    await sync.gravar("missoes", { id: id(400), titulo: "Café com a Ana", area: "marido", status: "aberta", data_planejada: HOJE, hora: "09:30", duracao_min: 60, origem: "manual" });
    await sync.gravar("missoes", { id: id(401), titulo: "Ligar para o banco", area: "financas", status: "aberta", data_planejada: HOJE, hora: "10:00", duracao_min: 60, origem: "manual" });
    const r = abrir("/");
    const fita = await waitFor(() => { const f = document.querySelector(".n-fita"); expect(f).not.toBeNull(); return f!; }, { timeout: 4000 });
    await r.findAllByText("Café com a Ana");
    const evs = [...fita.querySelectorAll<HTMLElement>(".n-ev")];
    const cafe = evs.find((e) => e.textContent === "Café com a Ana")!, banco = evs.find((e) => e.textContent === "Ligar para o banco")!;
    for (const e of [cafe, banco]) { expect(e.className).toContain("meia"); expect(e.className).not.toContain("mudo"); }
    expect(cafe.style.top).not.toBe(banco.style.top);
    const agora = fita.querySelector(".n-agora")!;
    expect(agora.compareDocumentPosition(cafe) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
