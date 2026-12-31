// Conectar aparelhos (Etapa 1): gerarCodigo, usarCodigo e desconectarOutros no app,
// com o Supabase e a função parear simulados.
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = {
  getSession: vi.fn(),
  verifyOtp: vi.fn(),
  signOut: vi.fn(),
  setSession: vi.fn(),
};
vi.mock("../src/dados/supabase", () => ({
  SUPABASE_URL: "https://cerne.supabase.co",
  SUPABASE_CHAVE_PUBLICA: "chave-publica",
  supabase: { auth },
}));
const { gerarCodigo, usarCodigo, desconectarOutros, ErroParear } = await import("../src/app/sessao");

const resposta = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status });
let fetchFalso: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.clearAllMocks();
  fetchFalso = vi.fn();
  vi.stubGlobal("fetch", fetchFalso);
  auth.getSession.mockResolvedValue({ data: { session: { access_token: "sessao-deste" } } });
  auth.verifyOtp.mockResolvedValue({ error: null });
  auth.signOut.mockResolvedValue({ error: null });
});
const motivo = async (p: Promise<unknown>) => { try { await p; return "ok"; } catch (e) { return e instanceof ErroParear ? e.motivo : String(e); } };

describe("gerarCodigo", () => {
  it("manda a sessão deste aparelho e devolve o código e a hora em que vence", async () => {
    fetchFalso.mockResolvedValue(resposta(200, { codigo: "48217396", expira_em: "2027-01-20T12:05:00.000Z" }));
    const antes = Date.now();
    const r = await gerarCodigo();
    expect(r.codigo).toBe("48217396");
    // conta 5 minutos pelo relógio do aparelho, mesmo que o do servidor esteja diferente
    expect(r.expiraEm.getTime() - antes).toBeGreaterThanOrEqual(5 * 60_000 - 50);
    expect(r.expiraEm.getTime() - antes).toBeLessThanOrEqual(5 * 60_000 + 50);
    const [url, init] = fetchFalso.mock.calls[0];
    expect(url).toBe("https://cerne.supabase.co/functions/v1/parear");
    expect(JSON.parse(init.body)).toEqual({ acao: "gerar" });
    expect(init.headers.Authorization).toBe("Bearer sessao-deste");
  });
  it("sem internet, sem sessão e com o limite da hora, diz o motivo", async () => {
    fetchFalso.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await motivo(gerarCodigo())).toBe("sem-internet");
    fetchFalso.mockResolvedValue(resposta(429, {}));
    expect(await motivo(gerarCodigo())).toBe("limite");
    auth.getSession.mockResolvedValue({ data: { session: null } });
    expect(await motivo(gerarCodigo())).toBe("sessao");
  });
});

describe("usarCodigo", () => {
  it("troca o código por uma sessão própria deste aparelho (verifyOtp), sem copiar sessão", async () => {
    fetchFalso.mockResolvedValue(resposta(200, { token_hash: "th" }));
    await usarCodigo("4821-7396");
    const [, init] = fetchFalso.mock.calls[0];
    expect(JSON.parse(init.body)).toEqual({ acao: "usar", codigo: "48217396" });
    expect(init.headers.Authorization).toBeUndefined();
    expect(auth.verifyOtp).toHaveBeenCalledWith({ token_hash: "th", type: "email" });
    expect(auth.setSession).not.toHaveBeenCalled();
  });
  it("código errado, vencido ou usado: o mesmo motivo; código incompleto nem vai ao servidor", async () => {
    fetchFalso.mockResolvedValue(resposta(401, { erro: "x" }));
    expect(await motivo(usarCodigo("48217396"))).toBe("codigo");
    expect(auth.verifyOtp).not.toHaveBeenCalled();
    fetchFalso.mockClear();
    expect(await motivo(usarCodigo("4821"))).toBe("codigo");
    expect(fetchFalso).not.toHaveBeenCalled();
  });
});

describe("desconectarOutros", () => {
  it("tira só os outros aparelhos da conta", async () => {
    await desconectarOutros();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "others" });
  });
});
