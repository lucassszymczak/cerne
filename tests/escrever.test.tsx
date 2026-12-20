// Página do dia: salva sozinha a cada 5 s, sobrevive a recarregar sem internet e "Fechar a página" soma o XP no teto.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { IDBFactory } from "fake-indexeddb";
import { Sync, type Remoto } from "../src/dados/sync";
import { idDe } from "../src/app/ids";
import { xpDoDia, type Registros } from "../src/jogo";

const estado = vi.hoisted(() => ({ sync: null as unknown }));
vi.mock("../src/app/sessao", () => ({ useSessao: () => ({ sync: estado.sync }) }));
vi.mock("@fontsource/courier-prime/latin-400.css", () => ({}));
vi.mock("../src/ui/maquina.css", () => ({}));
const { usePagina } = await import("../src/telas/Escrever");

// sem internet: o servidor nunca responde
const remoto: Remoto = { gravar: () => new Promise(() => {}), apagar: () => new Promise(() => {}), buscarDesde: async () => [], listarIds: async () => [] };
const USER = "00000000-0000-4000-8000-0000000000bb";
const DIA = "2027-01-20";
let sync: Sync;
beforeEach(async () => {
  (globalThis as any).indexedDB = new IDBFactory();
  sync = await Sync.abrir(USER, remoto, { autoEnviar: false });
  estado.sync = sync;
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

const jogoCom = (paginas: unknown[] = []) => ({ paginas, registros: { paginas: [] } }) as never;

describe("página do dia", () => {
  it("salva a cada 5 s e continua lá ao recarregar sem internet", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const { result } = renderHook(() => usePagina(jogoCom(), DIA));
    act(() => result.current.mudar("Acordei cedo e treinei no escuro.", 20_000));
    expect(await sync.obter("paginas", idDe(USER, "pagina", DIA))).toBeUndefined();
    await act(async () => { vi.advanceTimersByTime(5000); });
    await vi.waitFor(async () => expect((await sync.obter<any>("paginas", idDe(USER, "pagina", DIA)))?.texto).toBe("Acordei cedo e treinei no escuro."));
    // "recarregar": outro Sync lendo o mesmo aparelho
    const depois = await Sync.abrir(USER, remoto, { autoEnviar: false });
    const linha = await depois.obter<any>("paginas", idDe(USER, "pagina", DIA));
    expect(linha).toMatchObject({ data: DIA, palavras: 6, minutos_escrevendo: 0 });
  });
  it("ao sair da tela, salva o que falta", async () => {
    const { result, unmount } = renderHook(() => usePagina(jogoCom(), DIA));
    act(() => result.current.mudar("Uma linha.", 0));
    unmount();
    await vi.waitFor(async () => expect((await sync.obter<any>("paginas", idDe(USER, "pagina", DIA)))?.texto).toBe("Uma linha."));
  });
  it("a escrita rende +1 por 100 palavras na área escolhida, dentro do teto de 40", () => {
    const base: Registros = { rotinas: [], registros: [], missoes: [], projetos: [], fases: [], blocos: [], paginas: [], coringas: [] };
    const pagina = { data: DIA, palavras: 340, area_xp: "conhecimento" as const, atualizado_em: `${DIA}T22:00:00Z` };
    expect(xpDoDia({ ...base, paginas: [{ ...pagina, area_xp: null }] }, DIA).xp).toBe(0);
    expect(xpDoDia({ ...base, paginas: [pagina] }, DIA).porArea.conhecimento).toBe(3);
    const blocos = Array.from({ length: 5 }, (_, i) => ({ area: "trabalho" as const, inicio: `${DIA}T1${i}:00:00Z`, termino_previsto: `${DIA}T1${i}:30:00Z`, concluido: true, minutos_validos: 80, atualizado_em: `${DIA}T1${i}:30:00Z` }));
    const dia = xpDoDia({ ...base, blocos, paginas: [pagina] }, DIA);
    expect(dia.xp).toBe(40);
    expect(dia.tetoAtingido).toBe(true);
  });
});
