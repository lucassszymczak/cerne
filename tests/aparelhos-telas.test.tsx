// Telas de "conectar aparelhos por código": Ajustes › Aparelhos e a entrada "Conectar este aparelho".
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { EstadoSync } from "../src/dados/sync";

const m = vi.hoisted(() => ({
  estado: { online: true, pendentes: 0, rejeitadas: 0, enviando: false, ultimaSync: new Date().toISOString() } as EstadoSync,
  sincronizar: vi.fn(async () => {}),
  gerarCodigo: vi.fn(),
  usarCodigo: vi.fn(),
  desconectarOutros: vi.fn(async () => {}),
  pedirCodigo: vi.fn(async () => {}),
}));

vi.mock("../src/app/sessao", () => {
  class ErroParear extends Error {
    constructor(public motivo: string) { super(motivo); }
  }
  return {
    ErroParear,
    useSessao: () => ({ sync: { sincronizar: m.sincronizar }, sessao: { user: { id: "u" } }, carregando: false }),
    useEstadoSync: () => m.estado,
    gerarCodigo: m.gerarCodigo,
    usarCodigo: m.usarCodigo,
    desconectarOutros: m.desconectarOutros,
    pedirCodigo: m.pedirCodigo,
    confirmarCodigo: vi.fn(),
    sair: vi.fn(),
  };
});
vi.mock("../src/dados/supabase", () => ({ supabase: {}, SUPABASE_URL: "https://x", SUPABASE_CHAVE_PUBLICA: "k" }));

const { Aparelhos, estadoDosAparelhos, codigoComEspaco, FRASE_DESCONECTAR } = await import("../src/telas/Aparelhos");
const { Login, TrazendoSuasCoisas, ERRO_CODIGO_APARELHO, FRASE_SAFARI, noSafariDoIphone } = await import("../src/app/Login");
const { ProvedorConfirmar } = await import("../src/ui/Confirmar");
const { ErroParear } = await import("../src/app/sessao");

beforeEach(() => {
  m.estado = { online: true, pendentes: 0, rejeitadas: 0, enviando: false, ultimaSync: new Date().toISOString() };
  vi.clearAllMocks();
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

const telaAparelhos = () => render(<MemoryRouter><ProvedorConfirmar><Aparelhos /></ProvedorConfirmar></MemoryRouter>);

describe("estado dos aparelhos", () => {
  it("tudo em dia, sincronizando e alterações aguardando", () => {
    const agora = Date.parse("2027-01-20T12:00:00Z");
    expect(estadoDosAparelhos({ online: true, pendentes: 0, rejeitadas: 0, enviando: false, ultimaSync: "2027-01-20T12:00:00Z" }, agora))
      .toMatchObject({ titulo: "Tudo em dia", linha: "Sincronizado agora", aguardando: false });
    expect(estadoDosAparelhos({ online: true, pendentes: 0, rejeitadas: 0, enviando: true }, agora).titulo).toBe("Sincronizando");
    expect(estadoDosAparelhos({ online: true, pendentes: 1, rejeitadas: 0, enviando: false }, agora).titulo).toBe("1 alteração aguardando");
    expect(estadoDosAparelhos({ online: false, pendentes: 3, rejeitadas: 0, enviando: false }, agora)).toMatchObject({ titulo: "3 alterações aguardando", aguardando: true });
    expect(codigoComEspaco("48217396")).toBe("4821 7396");
  });
});

describe("Ajustes › Aparelhos", () => {
  it("mostra Tudo em dia e, com fila, o botão Sincronizar agora", () => {
    const r = telaAparelhos();
    expect(r.getByText("Tudo em dia")).toBeTruthy();
    expect(r.queryByRole("button", { name: "Sincronizar agora" })).toBeNull();
    cleanup();
    m.estado = { ...m.estado, pendentes: 2 };
    const r2 = telaAparelhos();
    expect(r2.getByText("2 alterações aguardando")).toBeTruthy();
    fireEvent.click(r2.getByRole("button", { name: "Sincronizar agora" }));
    expect(m.sincronizar).toHaveBeenCalled();
  });

  it("gera o código, mostra 8 algarismos com a barra de tempo e some quando vence", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    m.gerarCodigo.mockResolvedValue({ codigo: "48217396", expiraEm: new Date(Date.now() + 5 * 60_000) });
    const r = telaAparelhos();
    fireEvent.click(r.getByRole("button", { name: "Conectar outro aparelho" }));
    const codigo = await r.findByLabelText("Código: 4821 7396");
    expect(codigo.textContent).toBe("48217396");
    expect(r.getByRole("progressbar", { name: "Tempo do código" })).toBeTruthy();
    expect(r.getByText(/Vale por 5 min e serve uma vez só\./)).toBeTruthy();
    expect(r.getByRole("button", { name: "Gerar outro código" })).toBeTruthy();
    await act(async () => { vi.advanceTimersByTime(5 * 60_000 + 1500); });
    expect(r.queryByLabelText("Código: 4821 7396")).toBeNull();
    expect(r.getByRole("button", { name: "Conectar outro aparelho" })).toBeTruthy();
  });

  it("sem internet, avisa que precisa de internet para gerar o código", async () => {
    m.gerarCodigo.mockRejectedValue(new ErroParear("sem-internet"));
    const r = telaAparelhos();
    fireEvent.click(r.getByRole("button", { name: "Conectar outro aparelho" }));
    expect((await r.findByRole("alert")).textContent).toBe("Precisa de internet para gerar o código.");
  });

  it("Desconectar os outros pede confirmação, sem window.confirm", async () => {
    const nativo = vi.spyOn(window, "confirm");
    const r = telaAparelhos();
    fireEvent.click(r.getByRole("button", { name: "Desconectar os outros" }));
    const dialogo = await r.findByRole("alertdialog");
    expect(dialogo.textContent).toContain(FRASE_DESCONECTAR);
    expect(dialogo.textContent).toContain("até 1 hora");
    expect(m.desconectarOutros).not.toHaveBeenCalled();
    const botoes = Array.from(dialogo.querySelectorAll("button")).filter((b) => b.textContent === "Desconectar os outros");
    fireEvent.click(botoes[0]);
    await waitFor(() => expect(m.desconectarOutros).toHaveBeenCalled());
    expect(nativo).not.toHaveBeenCalled();
  });
});

describe("entrada: Conectar este aparelho", () => {
  it("é a tela principal, com um campo numérico de verdade e rótulo", () => {
    const r = render(<Login />);
    expect(r.getByRole("heading", { name: "Conectar este aparelho" })).toBeTruthy();
    expect(r.getByText("No outro aparelho, abra Ajustes e toque em Aparelhos.")).toBeTruthy();
    const campo = r.getByLabelText("Código de 8 algarismos") as HTMLInputElement;
    expect(campo.getAttribute("inputmode")).toBe("numeric");
    expect(r.container.querySelectorAll(".entrada-casa")).toHaveLength(8);
    expect(r.getByRole("button", { name: "Conectar" })).toBeTruthy();
  });

  it("aceita colar com espaço ou traço e conecta sozinho nos 8 algarismos", async () => {
    m.usarCodigo.mockResolvedValue(undefined);
    const r = render(<Login />);
    const campo = r.getByLabelText("Código de 8 algarismos") as HTMLInputElement;
    fireEvent.change(campo, { target: { value: "4821-73" } });
    expect(campo.value).toBe("482173");
    expect(m.usarCodigo).not.toHaveBeenCalled();
    fireEvent.change(campo, { target: { value: "4821 7396" } });
    await waitFor(() => expect(m.usarCodigo).toHaveBeenCalledWith("48217396"));
    expect(m.usarCodigo).toHaveBeenCalledTimes(1);
    expect(m.pedirCodigo).not.toHaveBeenCalled(); // nenhum e-mail no caminho do código
  });

  it("código que não vale mostra o erro e limpa as casas", async () => {
    m.usarCodigo.mockRejectedValue(new ErroParear("codigo"));
    const r = render(<Login />);
    const campo = r.getByLabelText("Código de 8 algarismos") as HTMLInputElement;
    fireEvent.change(campo, { target: { value: "11112222" } });
    expect((await r.findByRole("alert")).textContent).toBe(ERRO_CODIGO_APARELHO);
    expect(campo.value).toBe("");
  });

  it("o link discreto abre o login por e-mail, e dá para voltar", () => {
    const r = render(<Login />);
    fireEvent.click(r.getByRole("button", { name: "Não tenho outro aparelho conectado" }));
    expect(r.getByRole("heading", { name: "Entrar por e-mail" })).toBeTruthy();
    expect(r.getByLabelText("E-mail")).toBeTruthy();
    fireEvent.click(r.getByRole("button", { name: "Voltar para o código do aparelho" }));
    expect(r.getByRole("heading", { name: "Conectar este aparelho" })).toBeTruthy();
  });

  it("no Safari do iPhone, avisa que o código vai no app instalado", () => {
    const iphone = { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1" } as Navigator;
    expect(noSafariDoIphone(iphone, false)).toBe(true);
    expect(noSafariDoIphone({ ...iphone, standalone: true } as Navigator, false)).toBe(false);
    expect(noSafariDoIphone(iphone, true)).toBe(false);
    expect(noSafariDoIphone({ userAgent: "Mozilla/5.0 (Macintosh)" } as Navigator, false)).toBe(false);
    const ua = vi.spyOn(navigator, "userAgent", "get").mockReturnValue(iphone.userAgent);
    render(<Login />);
    expect(screen.getByText(FRASE_SAFARI)).toBeTruthy();
    ua.mockRestore();
  });

  it("Trazendo suas coisas… enquanto a primeira sincronização não termina", () => {
    const r = render(<TrazendoSuasCoisas online />);
    expect(r.getByRole("status").textContent).toContain("Trazendo suas coisas…");
  });
});
