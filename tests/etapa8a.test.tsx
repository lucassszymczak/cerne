// Etapa 8a: com o modo jogo desligado, nenhuma tela do planner mostra XP, ouro,
// nível, rodada, "vencido", coringa, baú, passe, cupom, Floresta ou Loja; as telas
// do jogo mostram só a linha e o botão para ligar; desligar e religar não muda
// nenhum número do placar.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, waitFor } from "@testing-library/react";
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
const { aplicarModoJogo, FRASE_JOGO_DESLIGADO, FRASE_TELA_DO_JOGO } = await import("../src/app/modoJogo");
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
  await sync.gravar("temporadas", { id: id(100), numero: 1, inicio: "2027-01-10", fim: "2027-04-03", semanas_leves: [4, 8] });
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

const ROTAS = [
  "/", "/agenda", "/metas", "/dinheiro", "/revisao",
  "/missoes?ver=entrada", "/missoes?ver=hoje", "/missoes?ver=abertas", "/missoes?ver=feitas", "/missoes?ver=arquivadas",
  "/missoes?ver=projetos", "/missoes?ver=fila", `/missoes/${id(3001)}`, `/missoes/${id(2015)}`, `/projetos/${id(4001)}`, `/projetos/${id(4004)}`,
  "/foco", "/escrever", "/ritual/abertura", "/ritual/fechamento", "/ritual/rodada",
  "/ajustes", "/ajustes/nome", "/ajustes/rotinas", "/ajustes/aparencia", "/ajustes/foco", "/ajustes/escrever", "/ajustes/dados", "/ajustes/conta",
  "/ajustes/corrigir/2027-01-19", "/aparencia", "/agenda/semana", "/agenda/dia/2027-01-19", "/agenda/dia/2027-01-20", "/cartoes", `/cartoes/${id(3)}`, "/ajustes/cartoes", "/ajustes/numeros", "/ajustes/avisos", "/agenda/mural", "/dinheiro/contas/nova", "/ajustes/agenda",
];

describe("modo jogo desligado", () => {
  for (const rota of ROTAS) {
    it(`${rota} não mostra nada do jogo`, async () => {
      aplicarModoJogo(false);
      abrir(rota);
      await waitFor(() => expect(document.querySelector("main")).not.toBeNull(), { timeout: 4000 });
      await waitFor(() => expect(document.querySelector("main [aria-busy]")).toBeNull(), { timeout: 4000 });
      await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
      const t = texto();
      const achadas = [...t.matchAll(new RegExp(PROIBIDAS.source, "gi"))].map((m) => `«${t.slice(Math.max(0, m.index! - 45), m.index! + 25)}»`);
      expect(achadas, `${rota}:\n${achadas.join("\n")}`).toEqual([]);
      cleanup();
    });
  }

  it("a folha Mais não mostra Temporada nem Loja", async () => {
    aplicarModoJogo(false);
    const r = abrir("/");
    await waitFor(() => expect(r.getByRole("button", { name: "Mais" })).toBeInTheDocument());
    act(() => r.getByRole("button", { name: "Mais" }).click());
    const folha = await r.findByRole("dialog", { name: "Mais" });
    expect(folha.textContent).toContain("Missões");
    expect(folha.textContent).toContain("Revisão do mês");
    expect(folha.textContent).not.toMatch(PROIBIDAS);
    expect(folha.textContent).not.toContain("Temporada");
    cleanup();
  });

  for (const rota of ["/temporada", "/loja", "/floresta", "/bau/2027-01-10"]) {
    it(`${rota} mostra a linha e o botão para ligar`, async () => {
      aplicarModoJogo(false);
      const r = abrir(rota);
      await waitFor(() => expect(r.getByText(FRASE_TELA_DO_JOGO)).toBeInTheDocument());
      expect(r.getByRole("button", { name: "Ligar o modo jogo" })).toBeInTheDocument();
      cleanup();
    });
  }
});

describe("modo jogo ligado", () => {
  // o interruptor também fica em preferencias e chega pelo outro aparelho
  beforeAll(async () => { await sync.gravar("preferencias", { id: USER, modo_jogo: true }); });

  it("a folha Mais mostra Temporada e Loja com o ouro", async () => {
    aplicarModoJogo(true);
    const r = abrir("/");
    await waitFor(() => expect(r.getByRole("button", { name: "Mais" })).toBeInTheDocument());
    act(() => r.getByRole("button", { name: "Mais" }).click());
    const folha = await r.findByRole("dialog", { name: "Mais" });
    expect(folha.textContent).toContain("Temporada");
    expect(folha.textContent).toMatch(/\d+ ouro/);
    cleanup();
  });

  it("desligar e religar na hora, sem recarregar, não muda nenhum número do placar", async () => {
    aplicarModoJogo(true);
    const r = abrir("/");
    await waitFor(() => expect(document.querySelector("main")).not.toBeNull());
    await waitFor(() => expect(texto()).toContain("Placar"));
    const antes = texto();
    expect(antes).toMatch(PROIBIDAS); // com o jogo ligado, o placar aparece
    act(() => aplicarModoJogo(false));
    expect(texto()).not.toMatch(PROIBIDAS);
    act(() => aplicarModoJogo(true));
    expect(texto()).toBe(antes);
    r.unmount();
  });
});
