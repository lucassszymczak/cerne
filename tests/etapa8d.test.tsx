// Etapa 8d: Agenda (Mês com a % dos dias e a consistência, Semana, Folha do dia,
// o "+" com data e hora e a hora no detalhe da missão), com o jogo ligado e desligado.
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
  await sync.gravar("missoes", { id: id(3010), titulo: "Ligar para o contador", area: "financas", status: "aberta", data_planejada: HOJE, hora: "14:00", origem: "manual" });
  await sync.gravar("missoes", { id: id(3011), titulo: "Dentista", area: "corpo", status: "aberta", data_planejada: "2027-01-22", hora: "08:30", origem: "manual" });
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

describe("Mês", () => {
  it("% embaixo dos dias passados e a consistência do mês, sem nada do jogo", async () => {
    aplicarModoJogo(false);
    const r = abrir("/agenda");
    await pronto();
    await r.findByRole("heading", { name: "Janeiro" });
    // 10 a 19: os 3 cartões feitos; 1 a 9: nenhum
    expect(r.getByRole("gridcell", { name: "15 de janeiro, 100% dos cartões" })).toBeInTheDocument();
    expect(r.getByRole("gridcell", { name: "5 de janeiro, 0% dos cartões" })).toBeInTheDocument();
    expect(r.getByRole("gridcell", { name: "20 de janeiro, hoje" })).toBeInTheDocument();
    expect(r.getByRole("heading", { name: "Consistência de janeiro" })).toBeInTheDocument();
    expect(r.getByText("dias com 80% ou mais")).toBeInTheDocument();
    expect(texto()).not.toMatch(PROIBIDAS);
  });

  it("acerto D: o calendário não mostra %; a faixa tem uma barra por dia e o vermelho só a partir de 80%", async () => {
    aplicarModoJogo(false);
    const r = abrir("/agenda");
    await pronto();
    await r.findByRole("heading", { name: "Janeiro" });
    expect(document.querySelector(".cal")!.textContent).not.toMatch(/%/);
    expect(r.queryByText(/O visto marca/)).toBeNull();
    expect(r.getByRole("heading", { name: "Cartões feitos por dia" })).toBeInTheDocument();
    const cols = [...document.querySelectorAll(".fx-col")];
    expect(cols).toHaveLength(31);
    // futuros vazios; hoje (20) com o contorno
    expect(cols.slice(20).every((c) => !c.querySelector(".fx-barra"))).toBe(true);
    expect(cols[19].classList.contains("hoje")).toBe(true);
    let vermelhas = 0, cinzas = 0;
    for (const c of cols.slice(0, 19)) {
      const n = Number(c.querySelector(".fx-num")!.textContent);
      const forte = c.querySelector(".fx-barra")!.classList.contains("forte");
      expect(forte).toBe(n >= 80);
      forte ? vermelhas++ : cinzas++;
    }
    expect(vermelhas).toBeGreaterThan(0);
    expect(cinzas).toBeGreaterThan(0);
    expect([...document.querySelectorAll(".fx-rotulos span")].map((x) => x.textContent)).toEqual(["1", "8", "15", "22", "29", "hoje"]);
    expect(document.querySelectorAll(".fx-barras button, .fx-barras a").length).toBe(0);
    expect(r.getByText("15 : 100% dos cartões".replace(" :", ":"))).toBeInTheDocument();
  });

  it("Ver em tabela mostra cartão, % e dias feitos", async () => {
    aplicarModoJogo(false);
    const r = abrir("/agenda");
    await pronto();
    fireEvent.click(await r.findByRole("button", { name: /Ver em tabela/ }));
    const linha = r.getByRole("rowheader", { name: "Treino" }).closest("tr")!;
    expect(linha.textContent).toContain("52%");
    expect(linha.textContent).toContain("10 de 19");
  });

  it("com o jogo ligado, o visto dos dias vencidos continua", async () => {
    await sync.gravar("preferencias", { id: USER, modo_jogo: true });
    aplicarModoJogo(true);
    const r = abrir("/agenda");
    await pronto();
    await r.findByRole("heading", { name: "Janeiro" });
    expect(r.queryAllByRole("gridcell", { name: /dia vencido/ }).length).toBeGreaterThan(0);
    expect(r.getByText("O visto marca os dias vencidos.")).toBeInTheDocument();
    await sync.gravar("preferencias", { id: USER, modo_jogo: false });
    aplicarModoJogo(false);
  });
});

describe("Semana e Folha do dia", () => {
  it("Semana lista as missões com hora e conta os compromissos", async () => {
    aplicarModoJogo(false);
    const r = abrir("/agenda/semana");
    await pronto();
    await r.findByRole("heading", { name: "17 a 23 de janeiro" });
    expect(r.getByText("Dentista")).toBeInTheDocument();
    expect(r.getByText("08:30")).toBeInTheDocument();
    expect(r.getByText(/compromissos feitos nesta semana/)).toBeInTheDocument();
    expect(texto()).not.toMatch(PROIBIDAS);
  });

  it("Folha do dia: ordem pela hora, caixa conclui, linha vazia cria missão no dia", async () => {
    aplicarModoJogo(false);
    const r = abrir("/agenda/dia/2027-01-20");
    await pronto();
    const lista = await r.findByRole("list", { name: "Compromissos de 20 de janeiro" });
    const titulos = [...lista.querySelectorAll(".fd-titulo")].map((x) => x.textContent);
    expect(titulos).toEqual(["Ligar para o contador", "Fechar o relatório"]);
    fireEvent.click(r.getByRole("checkbox", { name: "Concluir Ligar para o contador" }));
    await waitFor(async () => expect((await sync.obter("missoes", id(3010)))?.status).toBe("feita"));
    const campo = r.getByLabelText("Escrever um compromisso em 20 de janeiro");
    fireEvent.change(campo, { target: { value: "Buscar o carro" } });
    fireEvent.keyDown(campo, { key: "Enter" });
    await waitFor(async () => {
      const m = (await sync.listar("missoes")).find((x: any) => x.titulo === "Buscar o carro");
      expect(m).toMatchObject({ status: "aberta", data_planejada: HOJE });
    });
  });

  it("Folha do dia: % dos cartões feitos ao lado da data; dia futuro não mostra", async () => {
    const r = abrir("/agenda/dia/2027-01-15");
    await pronto();
    expect(await r.findByText("100% dos cartões feitos")).toBeInTheDocument();
    cleanup();
    const f = abrir("/agenda/dia/2027-01-25");
    await pronto();
    await f.findByRole("heading", { name: /25/ });
    expect(f.queryByText(/dos cartões feitos/)).toBeNull();
  });

  it("o passado não muda: missão feita em dia passado não se desmarca", async () => {
    const r = abrir("/agenda/dia/2027-01-15");
    await pronto();
    expect(await r.findByRole("checkbox", { name: "Reabrir Missão do dia 15" })).toBeDisabled();
  });
});

describe("o + da Agenda e a hora da missão", () => {
  it("cria missão com título, dia, hora e área", async () => {
    aplicarModoJogo(false);
    const r = abrir("/agenda");
    await pronto();
    fireEvent.click(await r.findByRole("button", { name: "Nova missão ou bilhete" }));
    fireEvent.click(await r.findByRole("button", { name: /^Missão/ }));
    fireEvent.change(r.getByLabelText("O que é"), { target: { value: "Consulta" } });
    fireEvent.change(r.getByLabelText("Dia"), { target: { value: "2027-01-25" } });
    fireEvent.change(r.getByLabelText("Hora (opcional)"), { target: { value: "11:15" } });
    fireEvent.change(r.getByLabelText("Área (opcional)"), { target: { value: "corpo" } });
    fireEvent.click(r.getByRole("button", { name: "Marcar na agenda" }));
    await waitFor(async () => {
      const m = (await sync.listar("missoes")).find((x: any) => x.titulo === "Consulta");
      expect(m).toMatchObject({ data_planejada: "2027-01-25", hora: "11:15", area: "corpo", status: "aberta" });
    });
  });

  it("o detalhe da missão mostra e grava a hora", async () => {
    const r = abrir(`/missoes/${id(3010)}`);
    await pronto();
    const hora = await r.findByLabelText("Hora");
    expect(hora).toHaveValue("14:00");
    fireEvent.change(hora, { target: { value: "16:45" } });
    await waitFor(async () => expect((await sync.obter("missoes", id(3010)))?.hora).toBe("16:45"));
  });
});
