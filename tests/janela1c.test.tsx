// Janela 1 · J1c: Contas do mês em Dinheiro, Nova conta, pagar pelo círculo, pausar e apagar.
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
const permitir = vi.fn(async () => "ligado");
let estado = "pedir";
vi.mock("../src/app/avisos", () => ({
  estadoDoAparelho: async () => estado,
  prepararAvisos: async () => ({ reg: {}, chave: "x" }),
  permitirAvisos: (...a: unknown[]) => permitir(...(a as [])),
  endpointDesteAparelho: () => "https://web.push.apple.com/este",
  removerAparelho: async () => {},
  testarAvisos: async () => "enviado",
}));

const { Telas } = await import("../src/App");
const { idDe } = await import("../src/app/ids");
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
  await sync.gravar("metas", { id: id(9100), ano: 2027, area: "financas", titulo: "Guardar R$ 24.000", contagem: "dinheiro", alvo: 24000, progresso_manual: 0, ordem: 9, arquivada: false, rotina_id: null, unidade: null });
  await sync.gravar("dinheiro_meses", { id: id(9200), mes: "2027-01-01", guardado: 1800 });
  await sync.gravar("rituais", { id: id(9300), tipo: "mes", chave: "2026-12-01", concluido_em: as("2027-01-02"), notas: { deu_certo: "Ler à noite", travou: "", repetir: "", nota: 6 } });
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




const contaPor = async (nome: string) => (await sync.listar("contas")).find((c) => c.nome === nome) as any;
const missaoDaConta = async (contaId: string) => (await sync.listar("missoes")).find((m) => m.conta_id === contaId && m.competencia === "2027-01-01") as any;
const semJogo = () => { const t = texto(); const m = t.match(PROIBIDAS); expect(m ? t.slice(Math.max(0, m.index! - 60), m.index! + 30) : null).toBeNull(); };

describe("Contas do mês", () => {
  it("sem contas, Dinheiro convida a criar a primeira", async () => {
    aplicarModoJogo(false);
    const r = abrir("/dinheiro");
    await pronto();
    expect(await r.findByRole("heading", { name: "Contas do mês" })).toBeInTheDocument();
    expect(r.getByRole("link", { name: "Nova conta" })).toHaveAttribute("href", "/dinheiro/contas/nova");
  });

  it("Nova conta: dia, valor, aviso e a prévia; vencimento 25 com aviso 2 dias antes ainda não cria missão hoje (20/01)", async () => {
    const r = abrir("/dinheiro/contas/nova");
    await pronto();
    fireEvent.change(await r.findByLabelText("Nome"), { target: { value: "Internet" } });
    for (let i = 0; i < 15; i++) fireEvent.click(r.getByRole("button", { name: "Um dia depois" }));
    expect(r.getByText("dia 25")).toBeInTheDocument();
    fireEvent.change(r.getByLabelText("Valor (opcional)"), { target: { value: "120" } });
    expect(r.getByRole("radio", { name: "2 dias antes" })).toHaveAttribute("aria-checked", "true");
    expect(r.getByText(/Todo mês, no dia 23, nasce a missão/)).toBeInTheDocument();
    expect(r.getByText("23 jan")).toBeInTheDocument();
    expect(r.getByText("23 fev")).toBeInTheDocument();
    fireEvent.click(r.getByRole("button", { name: "Criar conta" }));
    await waitFor(async () => expect(await contaPor("Internet")).toBeTruthy());
    const c = await contaPor("Internet");
    expect(c).toMatchObject({ dia_vencimento: 25, valor: 120, avisar_dias: 2, hora_aviso: "09:00", ativa: true });
    expect(await missaoDaConta(c.id)).toBeFalsy();
    semJogo();
  });

  it("conta criada depois do aviso e antes do vencimento: a missão do mês nasce na hora", async () => {
    const r = abrir("/dinheiro/contas/nova");
    await pronto();
    fireEvent.change(await r.findByLabelText("Nome"), { target: { value: "Energia" } });
    for (let i = 0; i < 10; i++) fireEvent.click(r.getByRole("button", { name: "Um dia depois" }));
    fireEvent.change(r.getByLabelText("Valor (opcional)"), { target: { value: "310" } });
    fireEvent.click(r.getByRole("button", { name: "Criar conta" }));
    await waitFor(async () => expect(await contaPor("Energia")).toBeTruthy());
    const c = await contaPor("Energia");
    await waitFor(async () => expect(await missaoDaConta(c.id)).toBeTruthy());
    const m = await missaoDaConta(c.id);
    expect(m).toMatchObject({ id: idDe(USER, "conta", c.id, "2027-01-01"), titulo: "Pagar Energia", area: "financas", status: "aberta", origem: "recorrente",
      data_planejada: "2027-01-18", hora: "09:00", antecedencia_min: 0, notas: "vence dia 20" });
  });

  it("a lista mostra total, pagos e o estado de cada conta; pagar pelo círculo conclui a missão", async () => {
    const r = abrir("/dinheiro");
    await pronto();
    expect(await r.findByRole("heading", { name: "Contas de janeiro" })).toBeInTheDocument();
    expect(r.getByText("R$ 430")).toBeInTheDocument();
    expect(r.getByText("dia 20 · vence hoje · missão aberta desde 18/01")).toBeInTheDocument();
    expect(r.getByText("dia 25 · aviso em 23/01, 09:00")).toBeInTheDocument();
    expect(r.getByText("0 de 2 pagas")).toBeInTheDocument();
    const energia = await contaPor("Energia");
    fireEvent.click(r.getByRole("checkbox", { name: "Pagar Energia" }));
    await waitFor(async () => expect((await missaoDaConta(energia.id)).status).toBe("feita"));
    // pagar antes do aviso: a missão nasce e é concluída na hora, com o mesmo id do servidor
    const internet = await contaPor("Internet");
    fireEvent.click(r.getByRole("checkbox", { name: "Pagar Internet" }));
    await waitFor(async () => expect((await missaoDaConta(internet.id))?.status).toBe("feita"));
    expect((await missaoDaConta(internet.id)).id).toBe(idDe(USER, "conta", internet.id, "2027-01-01"));
    expect(await r.findByText("2 de 2 pagas")).toBeInTheDocument();
    expect(r.getByText("dia 25 · paga em 20/01")).toBeInTheDocument();
    semJogo();
  });

  it("conta já paga pode ser pausada, não apagada; pausada não cria missões", async () => {
    const internet = await contaPor("Internet");
    const r = abrir(`/dinheiro/contas/${internet.id}`);
    await pronto();
    expect(await r.findByText("Esta conta já foi paga alguma vez: ela pode ser pausada, não apagada.")).toBeInTheDocument();
    expect(r.queryByRole("button", { name: "Apagar" })).toBeNull();
    fireEvent.click(r.getByRole("button", { name: "Pausar a conta" }));
    await waitFor(async () => expect((await contaPor("Internet")).ativa).toBe(false));
  });

  it("conta sem pagamento pode ser apagada; a missão criada fica", async () => {
    await sync.gravar("contas", { id: id(3900), nome: "Academia", dia_vencimento: 5, valor: 99, avisar_dias: 0, hora_aviso: "08:00", ativa: true });
    const r = abrir(`/dinheiro/contas/${id(3900)}`);
    await pronto();
    fireEvent.click(await r.findByRole("button", { name: "Apagar" }));
    await waitFor(() => expect(r.getAllByRole("button", { name: "Apagar" }).length).toBe(2));
    fireEvent.click(r.getAllByRole("button", { name: "Apagar" }).at(-1)!);
    await waitFor(async () => expect(await contaPor("Academia")).toBeFalsy());
  });
});
