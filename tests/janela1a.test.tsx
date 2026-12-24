// Janela 1 · J1a: Ajustes › Avisos, "Avisar no celular" e a hora do aviso que acompanha a missão.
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


describe("hora do aviso acompanha a missão", () => {
  it("é calculada ao gravar, muda com a hora e some sem hora", async () => {
    await sync.gravar("missoes", { id: id(3500), titulo: "Ligar para o banco", status: "aberta", data_planejada: HOJE, hora: "14:00", antecedencia_min: 10 });
    expect((await sync.obter("missoes", id(3500)))?.lembrar_em).toBe("2027-01-20T16:50:00.000Z");
    await sync.gravar("missoes", { id: id(3500), hora: "15:30" });
    expect((await sync.obter("missoes", id(3500)))?.lembrar_em).toBe("2027-01-20T18:20:00.000Z");
    await sync.gravar("missoes", { id: id(3500), data_planejada: "2027-01-21" });
    expect((await sync.obter("missoes", id(3500)))?.lembrar_em).toBe("2027-01-21T18:20:00.000Z");
    await sync.gravar("missoes", { id: id(3500), hora: null });
    expect((await sync.obter("missoes", id(3500)))?.lembrar_em).toBeNull();
  });

  it("bilhete que virou tarefa não guarda hora de aviso: quem avisa é a missão", async () => {
    await sync.gravar("notas", { id: id(3600), titulo: "Presente", data: HOJE, hora: "14:00", antecedencia_min: 5 });
    expect((await sync.obter("notas", id(3600)))?.lembrar_em).toBe("2027-01-20T16:55:00.000Z");
    await sync.gravar("notas", { id: id(3600), missao_id: id(3010) });
    expect((await sync.obter("notas", id(3600)))?.lembrar_em).toBeNull();
  });
});

describe("Ajustes › Avisos", () => {
  it("abre com a explicação e o botão Permitir avisos; o pedido só sai no toque", async () => {
    aplicarModoJogo(false);
    estado = "pedir";
    const r = abrir("/ajustes/avisos");
    await pronto();
    expect(await r.findByText(/o Cerne precisa da sua permissão/)).toBeInTheDocument();
    expect(permitir).not.toHaveBeenCalled();
    fireEvent.click(await r.findByRole("button", { name: "Permitir avisos" }));
    await waitFor(() => expect(permitir).toHaveBeenCalledTimes(1));
    expect(await r.findByRole("button", { name: "Testar" })).toBeInTheDocument();
    { const t = texto(); const m = t.match(PROIBIDAS); expect(m ? t.slice(Math.max(0, m.index! - 60), m.index! + 30) : null).toBeNull(); }
  });

  it("sem o app instalado, mostra o passo do Safari no lugar do botão; bloqueado, nunca insiste", async () => {
    estado = "instalar";
    let r = abrir("/ajustes/avisos");
    await pronto();
    expect(await r.findByText("Instale pelo Safari: Compartilhar › Adicionar à Tela de Início.")).toBeInTheDocument();
    expect(r.queryByRole("button", { name: "Permitir avisos" })).toBeNull();
    cleanup();
    estado = "negado";
    r = abrir("/ajustes/avisos");
    await pronto();
    expect(await r.findByText("Os avisos estão bloqueados nos Ajustes do iPhone, em Notificações › Cerne.")).toBeInTheDocument();
    expect(r.queryByRole("button", { name: "Permitir avisos" })).toBeNull();
  });

  it("antecedência padrão e avisos fixos gravam nas preferências; com o jogo desligado, Revisão da semana", async () => {
    aplicarModoJogo(false);
    estado = "ligado";
    const r = abrir("/ajustes/avisos");
    await pronto();
    fireEvent.click(await r.findByRole("radio", { name: "30 min" }));
    await waitFor(async () => expect((await sync.obter("preferencias", USER))?.antecedencia_padrao_min).toBe(30));
    expect(r.getByRole("switch", { name: "Revisão da semana" })).toBeInTheDocument();
    expect(r.queryByText("Fim de rodada")).toBeNull();
    fireEvent.click(r.getByRole("switch", { name: "Abertura" }));
    await waitFor(async () => expect(((await sync.obter("preferencias", USER))?.avisos as any)?.abertura?.ligado).toBe(false));
    fireEvent.change(r.getByLabelText("Hora de Fechamento do dia"), { target: { value: "21:00" } });
    await waitFor(async () => expect(((await sync.obter("preferencias", USER))?.avisos as any)?.fechamento?.hora).toBe("21:00"));
    // o fechamento só oferece das 19:00 às 23:00
    const opcoes = [...(r.getByLabelText("Hora de Fechamento do dia") as HTMLSelectElement).options].map((o) => o.value);
    expect(opcoes[0]).toBe("19:00");
    expect(opcoes.at(-1)).toBe("23:00");
    { const t = texto(); const m = t.match(PROIBIDAS); expect(m ? t.slice(Math.max(0, m.index! - 60), m.index! + 30) : null).toBeNull(); }
  });

  it("lista os aparelhos que recebem, com este aparelho marcado", async () => {
    await sync.gravar("push_inscricoes", { id: id(3700), endpoint: "https://web.push.apple.com/este", p256dh: "p", auth: "a", aparelho: "iPhone", falhas: 0 });
    await sync.gravar("push_inscricoes", { id: id(3701), endpoint: "https://fcm.googleapis.com/outro", p256dh: "p", auth: "a", aparelho: "Computador · Chrome", falhas: 0 });
    const r = abrir("/ajustes/avisos");
    await pronto();
    expect(await r.findByText(/este aparelho · desde/)).toBeInTheDocument();
    expect(r.getByRole("button", { name: "Remover Computador · Chrome" })).toBeInTheDocument();
  });
});

describe("Avisar no celular", () => {
  it("na missão com hora: liga com o padrão, escolhe a antecedência e recalcula a hora do aviso", async () => {
    estado = "ligado";
    await sync.gravar("preferencias", { id: USER, antecedencia_padrao_min: 10 });
    const r = abrir(`/missoes/${id(3010)}`);
    await pronto();
    fireEvent.click(await r.findByRole("switch", { name: "Avisar no celular" }));
    await waitFor(async () => expect((await sync.obter("missoes", id(3010)))?.lembrar_em).toBe("2027-01-20T16:50:00.000Z"));
    fireEvent.click(await r.findByRole("radio", { name: "1 hora" }));
    await waitFor(async () => expect((await sync.obter("missoes", id(3010)))?.lembrar_em).toBe("2027-01-20T16:00:00.000Z"));
    fireEvent.click(r.getByRole("switch", { name: "Avisar no celular" }));
    await waitFor(async () => expect((await sync.obter("missoes", id(3010)))?.lembrar_em).toBeNull());
  });

  it("sem permissão neste aparelho, ligar mostra antes a linha de explicação", async () => {
    estado = "pedir";
    permitir.mockClear();
    const r = abrir(`/missoes/${id(3011)}`);
    await pronto();
    fireEvent.click(await r.findByRole("switch", { name: "Avisar no celular" }));
    expect(await r.findByText(/o Cerne precisa da sua permissão/)).toBeInTheDocument();
    expect(permitir).not.toHaveBeenCalled();
  });
});
