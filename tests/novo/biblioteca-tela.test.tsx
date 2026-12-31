// Novo Cerne, Etapa 4a: tela Biblioteca (pôr na estante, ficha, Lendo agora, meta, conquista).
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { IDBFactory } from "fake-indexeddb";
import { Sync, type Remoto } from "../../src/dados/sync";

const USER = "00000000-0000-4000-8000-0000000000bb";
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

const id = (n: number) => `44000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const as = (dia: string, h = "12:00") => `${dia}T${h}:00-03:00`;
const HOJE = "2027-01-20";
// a busca nunca sai do teste: fetch falso que responde como a Open Library
const buscas: string[] = [];
let resposta: unknown = { docs: [] };

async function semear() {
  await sync.gravar("temporadas", { id: id(100), numero: 1, inicio: "2027-01-10", fim: "2027-05-01", semanas_leves: [4, 8] });
  await sync.gravar("livros", { id: id(1), titulo: "Dom Casmurro", autor: "Machado de Assis", paginas: 256, pagina_atual: 0, status: "quero", modelo: "vinho", comecado_em: null, terminado_em: null, criado_em: as("2027-01-02") });
  await sync.gravar("livros", { id: id(2), titulo: "Crime e castigo", autor: "Fiódor Dostoiévski", paginas: 592, pagina_atual: 212, status: "lendo", modelo: "areia", comecado_em: "2027-01-10", terminado_em: null, criado_em: as("2027-01-01") });
  await sync.gravar("livros", { id: id(3), titulo: "Walden", autor: "Henry David Thoreau", paginas: null, pagina_atual: 0, status: "lido", modelo: "musgo", comecado_em: null, terminado_em: "2027-01-05", criado_em: as("2026-12-01") });
  await sync.gravar("metas_leitura", { id: idDe(USER, "meta-leitura", "2027"), ano: 2027, livros: 24 });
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
  globalThis.fetch = (async (u: string) => { buscas.push(String(u)); return { ok: true, json: async () => resposta }; }) as never;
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

const livro = async (titulo: string) => (await sync.listar("livros")).find((x) => x.titulo === titulo) as Record<string, any> | undefined;

describe("Biblioteca", () => {
  it("abre com o total do ano, a meta, o livro em leitura e a estante", async () => {
    const r = abrir("/biblioteca");
    await r.findByRole("heading", { name: "livro lido em 2027" }, { timeout: 4000 }); // um livro só: singular
    expect(r.getByRole("button", { name: "Meta do ano: 24. Faltam 23" })).toBeInTheDocument();
    expect(r.getByText("de 592 páginas")).toBeInTheDocument();
    expect(r.getByText("Faltam 380.")).toBeInTheDocument();
    expect(r.getByRole("button", { name: "Dom Casmurro, Machado de Assis, 256 páginas" })).toBeInTheDocument();
    expect(r.getByRole("button", { name: "Walden, Henry David Thoreau, sem número de páginas" })).toBeInTheDocument();
    expect(r.queryByRole("heading", { name: "Na mesa" })).toBeNull(); // sem sobra, sem mesa
  });

  it("busca a partir de 3 letras, mostra até 4 opções e a linha Pôr; só o texto digitado sai", async () => {
    resposta = { docs: [
      { title: "Moby Dick", author_name: ["Herman Melville"], number_of_pages_median: 648 },
      { title: "Moby Dick", author_name: ["Herman Melville"] },
      { title: "Moby-Dick em quadrinhos", author_name: ["Autor"], number_of_pages_median: 64 },
      { title: "Outro", author_name: ["B"] }, { title: "Quinto", author_name: ["C"] },
    ] };
    const r = abrir("/biblioteca");
    const campo = await r.findByLabelText("Digite o título, o autor ou os dois", {}, { timeout: 4000 });
    fireEvent.change(campo, { target: { value: "Mo" } });
    await act(async () => { await new Promise((x) => setTimeout(x, 800)); });
    expect(buscas).toHaveLength(0);
    fireEvent.change(campo, { target: { value: "Moby Dick, Herman Melville" } });
    await r.findByRole("button", { name: /648 páginas/ }, { timeout: 3000 });
    expect(buscas).toHaveLength(1);
    const u = new URL(buscas[0]);
    expect(u.host).toBe("openlibrary.org");
    expect(u.searchParams.get("q")).toBe("Moby Dick, Herman Melville");
    const opcoes = r.getByRole("list", { name: "Opções" }).querySelectorAll("button");
    expect(opcoes.length).toBeLessThanOrEqual(5);
    expect(opcoes[opcoes.length - 1].textContent).toContain('Pôr "Moby Dick"');
    expect(opcoes[opcoes.length - 1].textContent).toContain("Herman Melville");
  });

  it("Pôr na estante: formulário com o cursor nas páginas, grava em Quero ler e avisa", async () => {
    resposta = { docs: [{ title: "A peste", author_name: ["Albert Camus"], number_of_pages_median: 288 }] };
    const r = abrir("/biblioteca");
    const campo = await r.findByLabelText("Digite o título, o autor ou os dois", {}, { timeout: 4000 });
    fireEvent.change(campo, { target: { value: "a peste camus" } });
    act(() => r.getByRole("button", { name: /^Pôr "a peste camus"/ }).click());
    const pag = r.getByLabelText("Número de páginas") as HTMLInputElement;
    expect(document.activeElement).toBe(pag);
    expect(pag.getAttribute("inputmode")).toBe("numeric");
    expect(r.getByText("Está no fim do livro. Pode deixar em branco e pôr depois.")).toBeInTheDocument();
    act(() => within(document.querySelector(".n-bib-form") as HTMLElement).getByRole("button", { name: "Voltar" }).click());
    const opcao = await r.findByRole("button", { name: /288 páginas/ }, { timeout: 3000 });
    act(() => opcao.click());
    expect((r.getByLabelText("Título") as HTMLInputElement).value).toBe("A peste");
    expect((r.getByLabelText("Número de páginas") as HTMLInputElement).value).toBe("288");
    expect(r.getByText("Confira no seu exemplar: muda de uma edição para outra.")).toBeInTheDocument();
    fireEvent.change(r.getByLabelText("Número de páginas"), { target: { value: "29a6" } });
    expect((r.getByLabelText("Número de páginas") as HTMLInputElement).value).toBe("296");
    act(() => r.getByRole("button", { name: "Pôr na estante" }).click());
    await r.findByText('A peste entrou em "Quero ler".', {}, { timeout: 3000 });
    const l = await livro("A peste");
    expect(l).toMatchObject({ autor: "Albert Camus", paginas: 296, status: "quero", pagina_atual: 0 });
    await r.findByRole("button", { name: "A peste, Albert Camus, 296 páginas" });
  });

  it("livro repetido (sem acento e sem caixa) não entra", async () => {
    const r = abrir("/biblioteca");
    const campo = await r.findByLabelText("Digite o título, o autor ou os dois", {}, { timeout: 4000 });
    fireEvent.change(campo, { target: { value: "dom casmurro, machado de assís" } });
    act(() => r.getByRole("button", { name: /^Pôr "dom casmurro"/ }).click());
    act(() => r.getByRole("button", { name: "Pôr na estante" }).click());
    await r.findByText("Esse já está na sua biblioteca.", {}, { timeout: 3000 });
    expect((await sync.listar("livros")).filter((x) => String(x.titulo).toLowerCase() === "dom casmurro")).toHaveLength(1);
  });

  it("+5 páginas e Estou na página mexem só no livro", async () => {
    const r = abrir("/biblioteca");
    const b5 = await r.findByRole("button", { name: "+5 páginas" }, { timeout: 4000 });
    act(() => b5.click());
    await waitFor(async () => expect((await livro("Crime e castigo"))?.pagina_atual).toBe(217));
    act(() => r.getByRole("button", { name: "Estou na página…" }).click());
    fireEvent.change(r.getByLabelText("Estou na página"), { target: { value: "9999" } });
    act(() => r.getByRole("button", { name: "Salvar" }).click());
    await waitFor(async () => expect((await livro("Crime e castigo"))?.pagina_atual).toBe(592)); // não passa do fim
    expect(await sync.listar("baus")).toHaveLength(0); // ouro
    expect(await sync.listar("rotinas_registro")).toHaveLength(0); // XP
  });

  it("Começar outro livro devolve o atual a Quero ler com a página guardada", async () => {
    const r = abrir("/biblioteca");
    const dom = await r.findByRole("button", { name: "Dom Casmurro, Machado de Assis, 256 páginas" }, { timeout: 4000 });
    act(() => dom.click());
    const dlg = await r.findByRole("dialog");
    expect(dlg.textContent).toContain("Dom Casmurro");
    act(() => r.getByRole("button", { name: "Começar a ler" }).click());
    await waitFor(async () => expect((await livro("Dom Casmurro"))?.status).toBe("lendo"));
    const antigo = await livro("Crime e castigo");
    expect(antigo).toMatchObject({ status: "quero", pagina_atual: 592 });
  });

  it("Terminei: data de hoje, vai para Lidos e, com o modo jogo, vira conquista sem XP nem ouro", async () => {
    const r = abrir("/biblioteca");
    await r.findByText("Lendo agora", {}, { timeout: 4000 });
    act(() => r.getByRole("button", { name: "Terminei" }).click());
    await r.findByText("Conquista: Terminou Dom Casmurro.", {}, { timeout: 3000 });
    const l = await livro("Dom Casmurro");
    expect(l).toMatchObject({ status: "lido", terminado_em: HOJE });
    const conq = await sync.listar("conquistas");
    expect(conq.some((c) => String(c.nome) === "Terminou Dom Casmurro")).toBe(true);
    expect(await sync.listar("baus")).toHaveLength(0); // ouro
    expect(await sync.listar("rotinas_registro")).toHaveLength(0); // XP
    await r.findByRole("button", { name: "Meta do ano: 24. Faltam 22" });
    expect(r.getByRole("heading", { level: 1 }).textContent).toBe("livros lidos em 2027"); // dois: plural
  });

  it("ficha de um lido mostra a data; Editar troca as páginas e Tirar pede confirmação", async () => {
    const r = abrir("/biblioteca");
    const w = await r.findByRole("button", { name: "Walden, Henry David Thoreau, sem número de páginas" }, { timeout: 4000 });
    act(() => w.click());
    const dlg = await r.findByRole("dialog");
    expect(dlg.textContent).toContain("Terminou em");
    expect(r.queryByRole("button", { name: "Começar a ler" })).toBeNull();
    act(() => r.getByRole("button", { name: "Editar" }).click());
    expect(document.activeElement).toBe(r.getByLabelText("Número de páginas"));
    fireEvent.change(r.getByLabelText("Número de páginas"), { target: { value: "352" } });
    act(() => r.getByRole("button", { name: "Salvar" }).click());
    await waitFor(async () => expect((await livro("Walden"))?.paginas).toBe(352));
    const w2 = await r.findByRole("button", { name: "Walden, Henry David Thoreau, 352 páginas" });
    act(() => w2.click());
    act(() => r.getByRole("button", { name: "Editar" }).click());
    act(() => r.getByRole("button", { name: "Tirar da biblioteca" }).click());
    const conf = await r.findByRole("alertdialog");
    act(() => (conf.querySelector(".botao.crescer") as HTMLButtonElement).click());
    await waitFor(async () => expect(await livro("Walden")).toBeUndefined());
  });

  it("meta: tocar muda; Esc fecha a ficha", async () => {
    const r = abrir("/biblioteca");
    const m = await r.findByRole("button", { name: /^Meta do ano/ }, { timeout: 4000 });
    act(() => m.click());
    fireEvent.change(r.getByLabelText("Meta de livros em 2027"), { target: { value: "30" } });
    act(() => r.getByRole("button", { name: "Salvar" }).click());
    await waitFor(async () => expect((await sync.listar("metas_leitura"))[0]?.livros).toBe(30));
    const p = await r.findByRole("button", { name: /^A peste/ });
    act(() => p.click());
    await r.findByRole("dialog");
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(r.queryByRole("dialog")).toBeNull());
  });

  it("o Mais mostra Biblioteca logo depois de Escrever (sem livro em leitura: \"sua estante\")", async () => {
    const r = abrir("/hoje");
    const mais = await r.findAllByRole("button", { name: "Versões e mais" }, { timeout: 4000 });
    act(() => mais[0].click());
    const link = await r.findByRole("link", { name: /Biblioteca/ }, { timeout: 4000 });
    expect(link.textContent).toContain("sua estante");
    const nomes = within(link.closest("ul, nav, div") as HTMLElement).getAllByRole("link").map((a) => a.textContent ?? "");
    const i = nomes.findIndex((t) => t.startsWith("Escrever"));
    expect(nomes[i + 1]).toMatch(/^Biblioteca/);
  });
  it("com o hábito Leitura: 'Estou na página' conta como leitura de hoje e avisa", async () => {
    await sync.gravar("rotinas", { id: id(50), nome: "Leitura", area: "conhecimento", versao_completa: "20 páginas", versao_minima: "10 páginas", unidade: "paginas", quantidade_completa: 20, quantidade_minima: 10, conta_para_o_dia: true, ativa: true, criado_em: as("2027-01-01") });
    const r = abrir("/biblioteca");
    const peste = await r.findByRole("button", { name: /^A peste/ }, { timeout: 4000 });
    act(() => peste.click());
    act(() => r.getByRole("button", { name: "Começar a ler" }).click());
    const ir = await r.findByRole("button", { name: "Estou na página…" }, { timeout: 3000 });
    act(() => ir.click());
    fireEvent.change(r.getByLabelText("Estou na página"), { target: { value: "30" } });
    act(() => r.getByRole("button", { name: "Salvar" }).click());
    await r.findByText("+30 páginas em Leitura", {}, { timeout: 3000 });
    const reg = (await sync.listar("rotinas_registro")).find((x) => x.rotina_id === id(50)) as Record<string, any>;
    expect(reg).toMatchObject({ data: HOJE, quantidade: 30, versao: "completa" });
    expect((await livro("A peste"))?.pagina_atual).toBe(30);
    expect(Object.values(reg.detalhe.livros)).toEqual([30]);
  });
});
