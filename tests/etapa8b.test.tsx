// Etapa 8b: Hoje novo (números, caixa, horários, cartões), cartões abertos,
// oferta dos cartões novos e Ajustes › Cartões do seu dia.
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


const pronto = async () => {
  await waitFor(() => expect(document.querySelector("main")).not.toBeNull(), { timeout: 4000 });
  await act(async () => { await new Promise((r) => setTimeout(r, 80)); });
};

describe("Hoje novo", () => {
  it("mostra números do dia, caixa de entrada, horários e a grade de cartões", async () => {
    aplicarModoJogo(false);
    localStorage.setItem("cerne.novos-cartoes", "visto");
    const r = abrir("/");
    await pronto();
    await r.findByText("feitos hoje");
    expect(r.getByText("dia do ano")).toBeInTheDocument();
    expect(r.getByText("20")).toBeInTheDocument();
    expect(r.getByText(/1 para triar na Caixa de entrada/)).toBeInTheDocument();
    expect(r.getByText("Horários de hoje")).toBeInTheDocument();
    expect(r.getByText("Fechamento do dia")).toBeInTheDocument();
    expect(r.getByText("19:00")).toBeInTheDocument();
    expect(r.getByText("Deslize para concluir a missão")).toBeInTheDocument();
    const grade = document.querySelector(".cartoes-grade")!;
    expect(grade.querySelectorAll(".cartao-mini").length).toBe(4); // 3 rotinas + Foco
    expect(r.getByRole("link", { name: /Treino: abrir o cartão/ })).toHaveAttribute("href", `/cartoes/${id(1)}`);
    expect(texto()).not.toMatch(PROIBIDAS);
  });

  it("com o jogo ligado, mostra a rodada e o Seu dia sem o deslizar duplicado", async () => {
    aplicarModoJogo(true);
    await sync.gravar("preferencias", { id: USER, modo_jogo: true });
    const r = abrir("/");
    await pronto();
    await waitFor(() => expect(document.querySelector(".saudacao")?.textContent).toMatch(/Rodada \d+ de \d+ · dia \d+ de \d+ da temporada/), { timeout: 3000 }).catch(() => { throw new Error(document.querySelector(".saudacao")?.textContent ?? "sem saudação"); });
    expect(r.getAllByText("Deslize para concluir a missão").length).toBe(1);
    await sync.gravar("preferencias", { id: USER, modo_jogo: false });
    aplicarModoJogo(false);
  });

  it("a oferta de cartões novos aparece uma vez e só cria com confirmação", async () => {
    aplicarModoJogo(false);
    localStorage.removeItem("cerne.novos-cartoes");
    const antes = (await sync.listar("rotinas")).length;
    const r = abrir("/");
    await pronto();
    await r.findByText("Novos cartões: Sono, Água e Dias sem");
    const botao = r.getByRole("button", { name: "Adicionar ao Hoje" });
    expect(botao).toBeDisabled();
    fireEvent.click(r.getByRole("switch", { name: /Dias sem/ }));
    expect(botao).toBeDisabled(); // falta o nome do hábito
    fireEvent.change(r.getByLabelText("Dias sem ___"), { target: { value: "doce" } });
    fireEvent.click(r.getByRole("switch", { name: /Água/ }));
    expect((await sync.listar("rotinas")).length).toBe(antes);
    await act(async () => { fireEvent.click(botao); await new Promise((x) => setTimeout(x, 200)); });
    const rotinas = await sync.listar("rotinas") as any[];
    expect(rotinas.length).toBe(antes + 2);
    const doce = rotinas.find((x) => x.nome === "Dias sem doce");
    const agua = rotinas.find((x) => x.unidade === "copos");
    expect(doce.tipo).toBe("evitar");
    expect([doce.conta_para_o_dia, doce.combo_id ?? null, agua.conta_para_o_dia, agua.area]).toEqual([false, null, false, "corpo"]);
    expect(localStorage.getItem("cerne.novos-cartoes")).toBe("visto");
    cleanup();
    const r2 = abrir("/");
    await pronto();
    expect(r2.queryByText(/Novos cartões/)).toBeNull();
  });
});

describe("cartões abertos", () => {
  it("cada cartão tem leitura dos dados, Levar ao Claude e lápis", async () => {
    aplicarModoJogo(false);
    const r = abrir(`/cartoes/${id(3)}`);
    await pronto();
    await r.findByRole("heading", { name: "Leitura" });
    expect(r.getAllByText("Leitura dos seus dados").length).toBeGreaterThan(0);
    expect(r.getByRole("button", { name: "Levar o cartão Leitura ao Claude" })).toBeInTheDocument();
    expect(r.getByRole("button", { name: "Editar Leitura" })).toBeInTheDocument();
    expect(r.getByRole("button", { name: "Somar 10 páginas" })).toBeInTheDocument();
  });

  it("Levar ao Claude copia o resumo e abre o claude.ai; se a cópia falha, mostra o texto", async () => {
    aplicarModoJogo(false);
    const abrirJanela = vi.spyOn(window, "open").mockImplementation(() => null);
    const escrever = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText: escrever }, configurable: true });
    const r = abrir(`/cartoes/${id(1)}`);
    await pronto();
    const b = await r.findByRole("button", { name: "Levar o cartão Treino ao Claude" });
    await act(async () => { fireEvent.click(b); });
    expect(escrever).toHaveBeenCalledTimes(1);
    const resumo = (escrever.mock.calls[0] as unknown as [string])[0];
    expect(resumo).toContain("Treino");
    expect(resumo).not.toMatch(/Fechar o relatório|Ideia solta|texto/);
    expect(abrirJanela).toHaveBeenCalledWith("https://claude.ai/new", "_blank", "noopener");
    escrever.mockRejectedValueOnce(new Error("negado"));
    await act(async () => { fireEvent.click(b); });
    expect((r.getByLabelText(/Selecione e copie/) as HTMLTextAreaElement).value).toContain("Treino");
    abrirJanela.mockRestore();
  });
});

describe("Ajustes › Cartões do seu dia", () => {
  it("desce o primeiro cartão e grava a ordem em cartoes_hoje", async () => {
    aplicarModoJogo(false);
    const r = abrir("/ajustes/cartoes");
    await pronto();
    const subir = await r.findAllByRole("button", { name: /^Subir / });
    const descer = r.getAllByRole("button", { name: /^Descer / });
    expect(subir[0]).toBeDisabled();
    expect(descer.at(-1)).toBeDisabled();
    const nomes = subir.map((b) => b.getAttribute("aria-label")!.replace("Subir ", ""));
    await act(async () => { fireEvent.click(descer[0]); await new Promise((x) => setTimeout(x, 100)); });
    const p = (await sync.obter("preferencias", USER)) as any;
    const rotinas = (await sync.listar("rotinas")) as any[];
    const idDe = (n: string) => (n === "Foco" ? "foco" : rotinas.find((x) => x.nome === n).id);
    expect(p.cartoes_hoje).toEqual([idDe(nomes[1]), idDe(nomes[0]), ...nomes.slice(2).map(idDe)]);
  });

  it("Novo cartão de Dias sem abre o editor com o tipo fixo", async () => {
    aplicarModoJogo(false);
    const r = abrir("/ajustes/cartoes");
    await pronto();
    fireEvent.click(await r.findByRole("button", { name: /^Dias sem\s*um hábito/ }));
    expect(await r.findByText(/Novo cartão · /)).toBeInTheDocument();
    expect(r.getByLabelText("Dias sem ___")).toBeInTheDocument();
  });

  it("sem o cartão Sono, Novo cartão oferece o Sono, que abre preenchido e só cria ao salvar", async () => {
    aplicarModoJogo(false);
    const antes = (await sync.listar("rotinas")) as any[];
    expect(antes.some((x) => x.unidade === "min" && /^sono/i.test(x.nome))).toBe(false);
    const r = abrir("/ajustes/cartoes");
    await pronto();
    fireEvent.click(await r.findByRole("button", { name: /^Sono\s*horas por noite, com a lua no Hoje/ }));
    await r.findByText("Novo cartão · Sono");
    expect(r.queryByLabelText("Unidade")).toBeNull();
    expect(r.getByLabelText("Meta da noite: 7h30")).toBeInTheDocument();
    expect(r.getByLabelText("Mínimo da noite: 6h")).toBeInTheDocument();
    expect(r.getByLabelText("Nome")).toHaveAttribute("readonly");
    expect(r.queryByText("Ativa")).toBeNull();
    expect((await sync.listar("rotinas")).length).toBe(antes.length);
    await act(async () => { fireEvent.click(r.getByRole("button", { name: "Salvar rotina" })); await new Promise((x) => setTimeout(x, 200)); });
    const nova = ((await sync.listar("rotinas")) as any[]).find((x) => x.nome === "Sono");
    expect(nova).toMatchObject({ unidade: "min", quantidade_completa: 450, quantidade_minima: 360, area: "corpo", conta_para_o_dia: false,
      versao_completa: "7h30 de sono", versao_minima: "6h de sono" });
    expect(((await sync.obter("preferencias", USER)) as any).cartoes_hoje).toContain(nova.id);
    await waitFor(() => expect(r.queryByRole("button", { name: /^Sono\s*horas por noite/ })).toBeNull());
  });

  it("Números do Hoje: escolher dois grava numeros_hoje", async () => {
    aplicarModoJogo(false);
    const r = abrir("/ajustes/numeros");
    await pronto();
    const sono = await r.findByRole("button", { name: "Horas de foco na semana" });
    await act(async () => { fireEvent.click(sono); await new Promise((x) => setTimeout(x, 100)); });
    const p = (await sync.obter("preferencias", USER)) as any;
    expect(p.numeros_hoje).toHaveLength(2);
    expect(p.numeros_hoje).toContain("focosemana");
  });
});
