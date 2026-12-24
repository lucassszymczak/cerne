// Etapa 8c: Metas do ano (lista, nova meta, foco da temporada com no máximo 3,
// Levar ao Claude, projetos ligados) e o passo "Foco da temporada" na abertura.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { IDBFactory } from "fake-indexeddb";
import { Sync, type Remoto } from "../src/dados/sync";

const USER = "00000000-0000-4000-8000-0000000000aa";
let sync: Sync;

vi.mock("../src/app/sessao", () => ({
  useSessao: () => ({ sync, sessao: { user: { id: USER, email: "pessoa@teste" } }, carregando: false }),
  useEstadoSync: () => ({ online: false, pendentes: 0, rejeitadas: 0, enviando: false, ultimaSync: "2027-01-20T12:00:00Z" }),
  sair: async () => {},
}));
vi.mock("../src/app/captura", () => ({
  ENDERECO_CAPTURA: "https://exemplo", gerarToken: async () => "", listarTokens: async () => [], revogarToken: async () => {},
}));
vi.mock("../src/floresta/floresta.css", () => ({}));

const { Telas } = await import("../src/App");
const { aplicarModoJogo, FRASE_JOGO_DESLIGADO } = await import("../src/app/modoJogo");
const { ProvedorCelebrar } = await import("../src/ui/Celebrar");
const { ProvedorConfirmar } = await import("../src/ui/Confirmar");

/** Palavras do jogo que não podem aparecer com ele desligado. */
const PROIBIDAS = /\bXP\b|\bouro\b|n[íi]vel|\bnv\b|\brodadas?\b|vencid|coringa|\bba[úu]s?\b|\bpasse\b|cupo[mn]|floresta|\bloja\b/i;

const id = (n: number) => `10000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const as = (dia: string, h = "12:00") => `${dia}T${h}:00-03:00`;
const HOJE = "2027-01-20";

async function semear() {
  const rotina = (n: number, nome: string, area: string, extra: Record<string, unknown> = {}) => ({
    id: id(n), nome, area, versao_completa: "completa", versao_minima: "mínima", conta_para_o_dia: true, ativa: true, criado_em: as("2027-01-01"), ...extra,
  });
  const rotinas = [
    rotina(1, "Treino", "corpo"), rotina(2, "Oração", "fe"),
    rotina(3, "Leitura", "conhecimento", { unidade: "paginas", quantidade_completa: 20, quantidade_minima: 2 }),
  ];
  await sync.gravar("temporadas", { id: id(100), numero: 1, inicio: "2027-01-20", fim: "2027-04-13", semanas_leves: [4, 8] });
  for (const r of rotinas) {
    await sync.gravar("rotinas", r);
    await sync.gravar("rotinas_versoes", { id: id(r.id === id(1) ? 11 : r.id === id(2) ? 12 : 13), rotina_id: r.id, vale_de: "2027-01-01", area: r.area,
      quantidade_completa: (r as any).quantidade_completa ?? null, quantidade_minima: (r as any).quantidade_minima ?? null, unidade: (r as any).unidade ?? null,
      conta_para_o_dia: true, ativa: true });
  }
  for (let d = 10; d <= 19; d++) {
    const dia = `2027-01-${d}`;
    for (const [i, r] of rotinas.entries()) await sync.gravar("rotinas_registro", { id: id(1000 + d * 10 + i), rotina_id: r.id, data: dia, versao: "completa", quantidade: (r as any).unidade ? 20 : null });
    await sync.gravar("missoes", { id: id(2000 + d), titulo: `Missão do dia ${d}`, area: "trabalho", status: "feita", data_planejada: dia, posicao_top3: 1, feita_em: as(dia, "15:00"), origem: "manual" });
  }
  await sync.gravar("missoes", { id: id(3001), titulo: "Fechar o relatório", area: "trabalho", status: "aberta", data_planejada: HOJE, posicao_top3: 1, origem: "manual" });
  await sync.gravar("missoes", { id: id(3002), titulo: "Ideia solta", status: "entrada", origem: "manual" });
  await sync.gravar("missoes", { id: id(3003), titulo: "Curso antigo", area: "lazer", status: "arquivada", origem: "manual" });
  await sync.gravar("projetos", { id: id(4001), nome: "Relatório anual", area: "trabalho", status: "ativo", objetivo: "o", data_fim: "2027-02-28", entrega_minima: "e", primeira_acao: "a" });
  await sync.gravar("fases", { id: id(4002), projeto_id: id(4001), ordem: 1, titulo: "Levantar", concluida_em: as("2027-01-15") });
  await sync.gravar("fases", { id: id(4003), projeto_id: id(4001), ordem: 2, titulo: "Escrever" });
  await sync.gravar("projetos", { id: id(4004), nome: "Horta", status: "fila" });
  await sync.gravar("baus", { id: id(5001), rodada: "2027-01-10", premio: "ouro20" });
  await sync.gravar("blocos_foco", { id: id(6001), inicio: as("2027-01-19", "09:00"), termino_previsto: as("2027-01-19", "10:30"), duracao: 90, area: "trabalho", concluido: true, minutos_validos: 90 });
  await sync.gravar("paginas", { id: id(7001), data: "2027-01-19", texto: "texto", palavras: 1 });
  await sync.gravar("loja_itens", { id: id(8001), nome: "Café", preco: 50, ativo: true });
  await sync.gravar("preferencias", { id: USER, modo_jogo: false });
  const meta = (n: number, titulo: string, area: string, contagem: string, extra: Record<string, unknown> = {}) =>
    sync.gravar("metas", { id: id(9000 + n), ano: 2027, area, titulo, contagem, alvo: 150, progresso_manual: 0, ordem: n, arquivada: false, rotina_id: null, unidade: null, ...extra });
  await meta(1, "Treinar 150 vezes", "corpo", "rotina_dias", { rotina_id: id(1) });
  await meta(2, "Ler 6.000 páginas", "conhecimento", "rotina_soma", { rotina_id: id(3), alvo: 6000 });
  await meta(3, "300 horas de foco", "trabalho", "foco_horas", { alvo: 300 });
  await meta(4, "Inglês para reuniões", "conhecimento", "manual", { alvo: 6, unidade: "módulos", progresso_manual: 1 });
  await sync.gravar("projetos", { id: id(4001), meta_id: id(9001) });
}

function abrir(rota: string) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <ProvedorCelebrar><ProvedorConfirmar><Telas /></ProvedorConfirmar></ProvedorCelebrar>
    </MemoryRouter>,
  );
}

/** Texto visível da tela (sem a frase do interruptor, que explica o que fica escondido). */
const texto = () => (document.body.textContent ?? "").replace(FRASE_JOGO_DESLIGADO, "");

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



const pronto = async () => {
  await waitFor(() => expect(document.querySelector("main")).not.toBeNull(), { timeout: 4000 });
  await act(async () => { await new Promise((r) => setTimeout(r, 80)); });
};

describe("lista de metas", () => {
  it("agrupa por área, com o anel como média e a linha de progresso", async () => {
    aplicarModoJogo(false);
    const r = abrir("/metas");
    await pronto();
    await r.findByRole("heading", { name: "Metas de 2027" });
    expect(r.getByText(/4 metas em 3 áreas/)).toBeInTheDocument();
    // Treino: 10 dias (10 a 19/01)
    expect(r.getByText("10 de 150 dias · conta os dias de Treino")).toBeInTheDocument();
    // Leitura: 10 × 20 páginas
    expect(r.getByText("200 de 6.000 páginas · conta páginas de Leitura")).toBeInTheDocument();
    // Foco de trabalho: 90 min = 1h
    expect(r.getByText("1h de 300h · conta os blocos de foco de Trabalho")).toBeInTheDocument();
    // Conhecimento: média de 200/6000 (3,3%) e 1/6 (16,7%) = 10%
    expect(r.getByRole("img", { name: "Conhecimento: 10% em média" })).toBeInTheDocument();
    expect(texto()).not.toMatch(PROIBIDAS);
  });

  it("meta manual: +1 grava o progresso", async () => {
    const r = abrir("/metas");
    await pronto();
    await act(async () => { fireEvent.click(await r.findByRole("button", { name: "Somar 1 em Inglês para reuniões" })); await new Promise((x) => setTimeout(x, 80)); });
    expect(Number(((await sync.obter("metas", id(9004))) as any).progresso_manual)).toBe(2);
  });

  it("Plano mostra a rotina e o projeto ligados e o link para um novo projeto com a meta", async () => {
    const r = abrir("/metas");
    await pronto();
    const corpo = (await r.findByRole("heading", { name: "Corpo" })).closest("section")!;
    fireEvent.click(corpo.querySelector("button[aria-expanded]")!);
    const plano = corpo.querySelector(".plano")!;
    expect(plano.textContent).toContain("Rotina Treino");
    expect(plano.textContent).toContain("Projeto Relatório anual");
    const link = [...plano.querySelectorAll("a")].find((a) => a.textContent?.includes("Novo projeto para esta meta"))!;
    expect(link.getAttribute("href")).toMatch(/^\/largada\?meta=/);
  });

  it("Levar ao Claude leva os números da meta e nada de missões ou diário", async () => {
    const escrever = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText: escrever }, configurable: true });
    const abrirJanela = vi.spyOn(window, "open").mockImplementation(() => null);
    const r = abrir("/metas");
    await pronto();
    await act(async () => { fireEvent.click(await r.findByRole("button", { name: "Levar a meta Treinar 150 vezes ao Claude" })); });
    const t = (escrever.mock.calls[0] as unknown as [string])[0];
    expect(t).toBe("Minha meta de 2027: Treinar 150 vezes (área Corpo). Até 20/01: 10 (6%). Faltam 140 em 345 dias. Ligados: rotina Treino, projeto Relatório anual. Me ajude a montar um plano de ação por trimestre.");
    expect(t).not.toMatch(/Fechar o relatório|Ideia solta|texto/);
    abrirJanela.mockRestore();
  });
});

describe("nova meta e foco da temporada", () => {
  it("cria uma meta de dinheiro no foco da temporada", async () => {
    const r = abrir("/metas/nova");
    await pronto();
    const criar = await r.findByRole("button", { name: "Criar meta" });
    expect(criar).toBeDisabled();
    fireEvent.change(r.getByLabelText("Título"), { target: { value: "Guardar R$ 24.000" } });
    fireEvent.click(r.getByRole("radio", { name: "Finanças" }));
    fireEvent.click(r.getByRole("radio", { name: /Dinheiro guardado/ }));
    fireEvent.change(r.getByLabelText(/Alvo no ano/), { target: { value: "24000" } });
    fireEvent.click(r.getByRole("switch", { name: "Foco da temporada" }));
    await act(async () => { fireEvent.click(criar); await new Promise((x) => setTimeout(x, 150)); });
    const metas = (await sync.listar("metas")) as any[];
    const nova = metas.find((m) => m.titulo === "Guardar R$ 24.000");
    expect([nova.contagem, Number(nova.alvo), nova.area, nova.rotina_id]).toEqual(["dinheiro", 24000, "financas", null]);
    const foco = (await sync.listar("metas_temporada")) as any[];
    expect(foco.map((x) => x.meta_id)).toEqual([nova.id]);
  });

  it("o interruptor trava com 3 metas de foco", async () => {
    for (const n of [1, 2]) await sync.gravar("metas_temporada", { id: id(9500 + n), temporada_id: id(100), meta_id: id(9000 + n) });
    const r = abrir("/metas/nova");
    await pronto();
    const sw = await r.findByRole("switch", { name: "Foco da temporada" });
    expect(sw).toBeDisabled();
    expect(r.getByText(/Hoje: 3 de 3/)).toBeInTheDocument();
    for (const n of [1, 2]) await sync.apagar("metas_temporada", id(9500 + n));
  });
});

describe("abertura da temporada", () => {
  it("tem o passo Foco da temporada, com ou sem o jogo, e grava as escolhas", async () => {
    for (const x of (await sync.listar("metas_temporada")) as any[]) await sync.apagar("metas_temporada", x.id);
    aplicarModoJogo(false);
    const r = abrir("/ritual/abertura");
    await pronto();
    await r.findByRole("heading", { name: "Foco da temporada" });
    const caixas = r.getAllByRole("checkbox");
    fireEvent.click(caixas[0]); fireEvent.click(caixas[1]); fireEvent.click(caixas[2]);
    expect(caixas[3]).toBeDisabled();
    await act(async () => { fireEvent.click(r.getByRole("button", { name: /Empurrar estas 3 metas/ })); await new Promise((x) => setTimeout(x, 150)); });
    expect(((await sync.listar("metas_temporada")) as any[]).length).toBe(3);
    expect(r.queryByRole("heading", { name: "Foco da temporada" })).toBeNull();
  });
});
