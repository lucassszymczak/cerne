// Novo Cerne, Etapa 2: agenda nova (editor, lembrar_em, frase, arrastar, as duas agendas).
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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



const missao = async (i: number) => (await sync.listar("missoes")).find((m) => m.id === id(i)) as Record<string, any> | undefined;
const porTitulo = async (t: string) => (await sync.listar("missoes")).find((m) => m.titulo === t) as Record<string, any> | undefined;
const digitar = (el: HTMLElement, v: string) => fireEvent.change(el, { target: { value: v } });

describe("agenda nova", () => {
  it("o editor cria um compromisso com 1 h e a antecedência padrão; lembrar_em sai da hora", async () => {
    aplicarModoJogo(true);
    await versao("antigo", "nova");
    abrir(`/agenda/dia/${HOJE}`);
    fireEvent.click(await screen.findByRole("button", { name: /^Compromisso$/ }));
    const d = await screen.findByRole("dialog", { name: "Novo compromisso" });
    fireEvent.click(within(d).getByRole("button", { name: "Salvar" }));
    expect(within(d).getByRole("alert").textContent).toBe("Diga o que é o compromisso.");
    digitar(within(d).getByLabelText("O que é"), "Dentista");
    digitar(within(d).getByLabelText("Começa"), "16:20");
    expect((within(d).getByLabelText("Termina") as HTMLInputElement).value).toBe("17:20");
    expect(within(within(d).getByRole("radiogroup", { name: "Duração" })).getByRole("radio", { name: "1 h" }).getAttribute("aria-checked")).toBe("true");
    expect(within(d).getByRole("radio", { name: "10 min" }).getAttribute("aria-checked")).toBe("true");
    expect(within(d).getByText("O Cerne avisa às 16:10.")).toBeTruthy();
    expect(await within(d).findByText(/Os avisos estão desligados neste aparelho/)).toBeTruthy();
    expect(within(d).getByRole("link", { name: "Ligar" }).getAttribute("href")).toBe("/ajustes/avisos");
    fireEvent.click(within(within(d).getByRole("radiogroup", { name: "Avisar no celular" })).getByRole("radio", { name: "30 min" }));
    fireEvent.click(within(d).getByRole("button", { name: "Salvar" }));
    await waitFor(async () => expect(await porTitulo("Dentista")).toBeTruthy());
    const m = (await porTitulo("Dentista"))!;
    expect(m).toMatchObject({ data_planejada: HOJE, hora: "16:20", duracao_min: 60, antecedencia_min: 30, status: "aberta" });
    expect(new Date(m.lembrar_em).toISOString()).toBe(new Date(as(HOJE, "15:50")).toISOString());
    expect(await screen.findByRole("button", { name: /16:20 às 17:20, Dentista, sem área/ })).toBeTruthy();
  });

  it("editar muda lembrar_em; o fim antes do começo não salva; conflito só avisa; Tirar o horário apaga o aviso", async () => {
    await versao("antigo", "nova");
    await sync.gravar("missoes", { id: id(40), titulo: "Reunião", area: "trabalho", status: "aberta", data_planejada: HOJE, hora: "09:00", duracao_min: 60, antecedencia_min: 10, origem: "manual" });
    await sync.gravar("missoes", { id: id(41), titulo: "Ligação", area: "trabalho", status: "aberta", data_planejada: HOJE, hora: "14:00", duracao_min: 30, antecedencia_min: 0, origem: "manual" });
    abrir(`/agenda/dia/${HOJE}`);
    fireEvent.click(await screen.findByRole("button", { name: /14:00 às 14:30, Ligação/ }));
    let d = await screen.findByRole("dialog", { name: "Editar compromisso" });
    digitar(within(d).getByLabelText("Termina"), "13:00");
    fireEvent.click(within(d).getByRole("button", { name: "Salvar" }));
    expect(within(d).getByRole("alert").textContent).toBe("O fim precisa ser depois do começo.");
    digitar(within(d).getByLabelText("Começa"), "09:30"); // mantém 30 min? não: o fim inválido vira começo + duração
    expect(within(d).getByText("Você já tem Reunião às 09:00.")).toBeTruthy();
    fireEvent.click(within(d).getByRole("button", { name: "Salvar" }));
    await waitFor(async () => expect((await missao(41))!.hora).toBe("09:30"));
    expect(new Date((await missao(41))!.lembrar_em).toISOString()).toBe(new Date(as(HOJE, "09:30")).toISOString());

    fireEvent.click(await screen.findByRole("button", { name: /09:30 às .*, Ligação/ }));
    d = await screen.findByRole("dialog", { name: "Editar compromisso" });
    fireEvent.click(within(d).getByRole("button", { name: "Tirar o horário" }));
    await waitFor(async () => expect((await missao(41))!.hora).toBeNull());
    expect((await missao(41))!.lembrar_em).toBeNull();
    // vai para "Sem horário", com "Definir horário"
    const sh = await screen.findByRole("region", { name: /Sem horário/ });
    expect(await within(sh).findByText("Ligação")).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect((await missao(41))!.hora).toMatch(/^09:30/));
  });

  it("compromissos sobrepostos dividem a largura", async () => {
    await versao("antigo", "nova");
    abrir(`/agenda/dia/${HOJE}`);
    const a = await screen.findByRole("button", { name: /09:00 às 10:00, Reunião/ });
    const b = await screen.findByRole("button", { name: /09:30 às .*, Ligação/ });
    expect(a.style.width).toBe("calc(50% - 4px)");
    expect(b.style.left).toBe("calc(50% + 2px)");
  });

  it("arrastar com o mouse muda a hora de 15 em 15 min e o lembrete; o toque não arrasta", async () => {
    await versao("antigo", "nova");
    abrir(`/agenda/dia/${HOJE}`);
    const r = await screen.findByRole("button", { name: /09:00 às 10:00, Reunião/ });
    r.setPointerCapture = () => {};
    fireEvent.pointerDown(r, { pointerType: "touch", button: 0, clientX: 100, clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(r, { pointerType: "touch", clientX: 100, clientY: 200, pointerId: 1 });
    fireEvent.pointerUp(r, { pointerType: "touch", clientX: 100, clientY: 200, pointerId: 1 });
    expect((await missao(40))!.hora).toMatch(/^09:00/);
    fireEvent.pointerDown(r, { pointerType: "mouse", button: 0, clientX: 100, clientY: 100, pointerId: 2 });
    fireEvent.pointerMove(r, { pointerType: "mouse", clientX: 100, clientY: 170, pointerId: 2 }); // 70 px = 75 min
    fireEvent.pointerUp(r, { pointerType: "mouse", clientX: 100, clientY: 170, pointerId: 2 });
    await waitFor(async () => expect((await missao(40))!.hora).toBe("10:15"));
    expect(new Date((await missao(40))!.lembrar_em).toISOString()).toBe(new Date(as(HOJE, "10:05")).toISOString());
    expect(await screen.findByText("Reunião: qua, 10:15.")).toBeTruthy();
    await act(() => new Promise((r) => setTimeout(r, 80))); // o clique logo depois do arraste é engolido
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect((await missao(40))!.hora).toMatch(/^09:00/));
  });

  it("a frase vira compromisso, missão e item da Caixa de entrada, com Desfazer", async () => {
    await versao("antigo", "nova");
    abrir(`/agenda/semana/${HOJE}`);
    const caixa = await screen.findByLabelText(/Escreva o que precisa fazer/);
    digitar(caixa, "dentista ter 16h, comprar pão amanhã, ligar pro pai");
    fireEvent.submit(caixa.closest("form")!);
    expect(await screen.findByText("Dentista: ter, 26 jan, 16:00 · Comprar pão: qui, 21 jan · Ligar pro pai: Caixa de entrada")).toBeTruthy();
    await waitFor(async () => expect(await porTitulo("Ligar pro pai")).toBeTruthy());
    const dentes = (await sync.listar("missoes")).filter((m) => m.titulo === "Dentista" && m.data_planejada === "2027-01-26")[0] as Record<string, any>;
    expect(dentes).toMatchObject({ hora: "16:00", duracao_min: 60, status: "aberta" });
    expect(await porTitulo("Comprar pão")).toMatchObject({ data_planejada: "2027-01-21", status: "aberta" });
    expect((await porTitulo("Comprar pão"))!.hora ?? null).toBeNull();
    expect(await porTitulo("Ligar pro pai")).toMatchObject({ status: "entrada" });
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect(await porTitulo("Ligar pro pai")).toBeUndefined());
    expect((await sync.listar("missoes")).some((m) => m.data_planejada === "2027-01-26" && m.titulo === "Dentista")).toBe(false);
  });

  it("a semana no celular é uma lista por dia, cada um com +; o mês abre o dia; a visão fica lembrada", async () => {
    await versao("antigo", "nova");
    abrir(`/agenda/semana/${HOJE}`);
    expect(await screen.findByRole("heading", { level: 1, name: "17 a 23 de janeiro" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^Marcar compromisso em / })).toHaveLength(7);
    expect(localStorage.getItem("cerne.agenda.visao")).toBe("semana");
    cleanup();
    abrir("/agenda/mes/2027-01-01");
    expect(await screen.findByRole("heading", { level: 1, name: "Janeiro de 2027" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /^20 de janeiro, \d+% do dia, 3 compromissos/ }).getAttribute("href")).toBe(`/agenda/dia/${HOJE}`);
    cleanup();
    abrir("/agenda");
    expect(await screen.findByRole("heading", { level: 1, name: "Janeiro de 2027" })).toBeTruthy();
  });

  it("compromisso criado na agenda nova aparece na antiga, e o contrário", async () => {
    await sync.gravar("missoes", { id: id(50), titulo: "Pediatra", area: "pai", status: "aberta", data_planejada: HOJE, hora: "11:00", duracao_min: 30, origem: "manual" });
    await versao("antigo", "antiga");
    abrir(`/agenda/dia/${HOJE}`);
    expect((await screen.findAllByRole("link", { name: "Reunião" })).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Pediatra" }).length).toBeGreaterThan(0);
    cleanup();
    await versao("antigo", "nova");
    abrir(`/agenda/dia/${HOJE}`);
    expect(await screen.findByRole("button", { name: /11:00 às 11:30, Pediatra, Pai/ })).toBeTruthy();
  });

  it("feito antes de ontem fica só para ver; no Hoje novo, + Compromisso e os itens abrem o editor", async () => {
    await sync.gravar("missoes", { id: id(60), titulo: "Consulta antiga", status: "feita", feita_em: as("2027-01-15", "10:00"), data_planejada: "2027-01-15", hora: "09:00", duracao_min: 30, origem: "manual" });
    await versao("novo", "nova");
    abrir("/agenda/dia/2027-01-15");
    fireEvent.click(await screen.findByRole("button", { name: /09:00 às 09:30, Consulta antiga, sem área, feito/ }));
    const d = await screen.findByRole("dialog", { name: "Compromisso feito" });
    expect(within(d).getByLabelText("O que é").matches(":disabled")).toBe(true); // só as anotações mudam
    expect(within(d).getByRole("button", { name: "Salvar" })).toBeTruthy();
    expect(within(d).queryByRole("button", { name: "Excluir" })).toBeNull();
    cleanup();
    abrir("/");
    const ag = await screen.findByRole("region", { name: "A seguir" });
    fireEvent.click(within(ag).getAllByRole("button", { name: /11:00 às 11:30, Pediatra/ })[0]);
    expect(await screen.findByRole("dialog", { name: "Editar compromisso" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    fireEvent.click(within(ag).getByRole("button", { name: /^Compromisso$/ }));
    expect(await screen.findByRole("dialog", { name: "Novo compromisso" })).toBeTruthy();
    expect(screen.getByLabelText(/Escreva o que precisa fazer/)).toBeTruthy();
  });

  it("Excluir arquiva, com Desfazer; jogo desligado: nenhum número do jogo", async () => {
    aplicarModoJogo(false);
    await versao("antigo", "nova");
    const { container } = abrir(`/agenda/dia/${HOJE}`);
    fireEvent.click(await screen.findByRole("button", { name: /11:00 às 11:30, Pediatra/ }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Excluir" }));
    await waitFor(async () => expect((await missao(50))!.status).toBe("arquivada"));
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect((await missao(50))!.status).toBe("aberta"));
    expect(container.textContent).not.toMatch(/\bXP\b|ouro|nível/i);
    aplicarModoJogo(true);
  });
});

describe("anotações e links do compromisso", () => {
  const TEXTO = "Sala 3, 2º andar.\nReunião: https://meet.google.com/abc-defg-hij.\nPauta (www.exemplo.com.br/pauta), e javascript:alert(1)";
  const links = (d: HTMLElement) => within(d).queryAllByRole("link").filter((a) => a.getAttribute("target") === "_blank");

  it("cria com texto e dois links; reabre com tudo; cada link abre o site certo, fora do app; javascript: não vira botão", async () => {
    aplicarModoJogo(true);
    await versao("novo", "nova");
    abrir(`/agenda/dia/${HOJE}`);
    fireEvent.click((await screen.findAllByRole("button", { name: /^Compromisso$/ }))[0]);
    let d = await screen.findByRole("dialog", { name: "Novo compromisso" });
    const campo = within(d).getByLabelText("Anotações e links") as HTMLTextAreaElement;
    expect(campo.getAttribute("placeholder")).toBe("Endereço, pauta, link da reunião…");
    expect(campo.maxLength).toBe(2000);
    expect(campo.rows).toBe(3);
    digitar(within(d).getByLabelText("O que é"), "Reunião do projeto");
    digitar(within(d).getByLabelText("Começa"), "15:00");
    digitar(campo, TEXTO);
    const l = links(d);
    expect(l.map((a) => [a.textContent, a.getAttribute("href"), a.getAttribute("rel")])).toEqual([
      ["Abrir meet.google.com", "https://meet.google.com/abc-defg-hij", "noopener noreferrer"],
      ["Abrir exemplo.com.br", "https://www.exemplo.com.br/pauta", "noopener noreferrer"],
    ]);
    fireEvent.click(within(d).getByRole("button", { name: "Salvar" }));
    await waitFor(async () => expect((await porTitulo("Reunião do projeto"))?.notas).toBe(TEXTO));
    // de novo, pela agenda: o rótulo conta que há anotação
    fireEvent.click(await screen.findByRole("button", { name: /15:00 às 16:00, Reunião do projeto, com anotação, sem área/ }));
    d = await screen.findByRole("dialog", { name: "Editar compromisso" });
    expect((within(d).getByLabelText("Anotações e links") as HTMLTextAreaElement).value).toBe(TEXTO);
    expect(links(d)).toHaveLength(2);
  });

  it("a mesma anotação aparece na tela de Missões; mudar lá muda na agenda; apagar grava nulo", async () => {
    const m = (await porTitulo("Reunião do projeto"))!;
    abrir(`/missoes/${m.id}`);
    const notas = await screen.findByLabelText("Notas") as HTMLTextAreaElement;
    expect(notas.value).toBe(TEXTO);
    digitar(notas, "Levar o contrato. https://drive.google.com/x");
    fireEvent.blur(notas);
    await waitFor(async () => expect((await missao(0) ?? await porTitulo("Reunião do projeto"))!.notas).toBe("Levar o contrato. https://drive.google.com/x"));
    cleanup();
    abrir(`/agenda/dia/${HOJE}`);
    fireEvent.click(await screen.findByRole("button", { name: /Reunião do projeto, com anotação/ }));
    const d = await screen.findByRole("dialog", { name: "Editar compromisso" });
    expect((within(d).getByLabelText("Anotações e links") as HTMLTextAreaElement).value).toBe("Levar o contrato. https://drive.google.com/x");
    digitar(within(d).getByLabelText("Anotações e links"), "   \n ");
    fireEvent.click(within(d).getByRole("button", { name: "Salvar" }));
    await waitFor(async () => expect((await porTitulo("Reunião do projeto"))!.notas).toBeNull());
    expect(await screen.findByRole("button", { name: /15:00 às 16:00, Reunião do projeto, sem área/ })).toBeTruthy();
  });

  it("Tirar o horário, Excluir e Desfazer não apagam a anotação; Definir horário traz a anotação da missão", async () => {
    await sync.gravar("missoes", { id: id(70), titulo: "Visita técnica", status: "aberta", data_planejada: HOJE, hora: "17:00", duracao_min: 60, notas: "Rua A, 10", origem: "manual" });
    abrir(`/agenda/dia/${HOJE}`);
    fireEvent.click(await screen.findByRole("button", { name: /Visita técnica, com anotação/ }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Tirar o horário" }));
    await waitFor(async () => expect((await missao(70))!.hora).toBeNull());
    expect((await missao(70))!.notas).toBe("Rua A, 10");
    // sem horário: "Definir horário" abre o editor com a anotação
    fireEvent.click(await screen.findByRole("button", { name: "Definir horário de Visita técnica" }));
    let d = await screen.findByRole("dialog", { name: "Definir horário" });
    expect((within(d).getByLabelText("Anotações e links") as HTMLTextAreaElement).value).toBe("Rua A, 10");
    fireEvent.click(within(d).getByRole("button", { name: "Fechar" }));
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect((await missao(70))!.hora).toBe("17:00"));
    fireEvent.click(await screen.findByRole("button", { name: /Visita técnica, com anotação/ }));
    d = await screen.findByRole("dialog");
    fireEvent.click(within(d).getByRole("button", { name: "Excluir" }));
    await waitFor(async () => expect((await missao(70))!.status).toBe("arquivada"));
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect((await missao(70))!.status).toBe("aberta"));
    expect((await missao(70))!.notas).toBe("Rua A, 10");
  });

  it("feito e fora do prazo: só as anotações mudam, e o Salvar grava só elas; sem internet, fica na fila do aparelho", async () => {
    await sync.gravar("missoes", { id: id(71), titulo: "Consulta de dezembro", status: "feita", feita_em: as("2027-01-14", "10:00"), data_planejada: "2027-01-14", hora: "09:00", duracao_min: 30, area: "corpo", origem: "manual" });
    abrir("/agenda/dia/2027-01-14");
    fireEvent.click(await screen.findByRole("button", { name: /Consulta de dezembro/ }));
    const d = await screen.findByRole("dialog", { name: "Compromisso feito" });
    const campo = within(d).getByLabelText("Anotações e links") as HTMLTextAreaElement;
    expect(campo.matches(":disabled")).toBe(false);
    expect(within(d).getByLabelText("Começa").matches(":disabled")).toBe(true);
    digitar(campo, "Receita em www.receita.exemplo.com");
    expect(links(d).map((a) => a.getAttribute("href"))).toEqual(["https://www.receita.exemplo.com/"]);
    fireEvent.click(within(d).getByRole("button", { name: "Salvar" }));
    await waitFor(async () => expect((await missao(71))!.notas).toBe("Receita em www.receita.exemplo.com"));
    expect(await missao(71)).toMatchObject({ status: "feita", hora: "09:00", duracao_min: 30, area: "corpo", titulo: "Consulta de dezembro" });
    // o servidor está fora do ar neste teste: a gravação espera na fila, para subir depois
    const fila = (await (sync as any).db.getAll("fila")) as { tabela: string; id: string }[];
    expect(fila.some((x) => x.tabela === "missoes" && x.id === id(71))).toBe(true);
  });
});

