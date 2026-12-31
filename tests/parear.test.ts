// @vitest-environment node
// Conectar aparelhos por código (Etapa 1): a migração codigos_aparelho e a função parear,
// com o banco local (PGlite) no lugar do Supabase.
import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { bancoDeTeste, como } from "./db";
import { criarParear, ERRO_CODIGO, limparCodigo, sha256, sortearCodigo } from "../supabase/functions/_compartilhado/parear";

const LUCAS = "11111111-1111-4111-8111-111111111111";
const OUTRA = "22222222-2222-4222-8222-222222222222";
const SESSOES: Record<string, string> = { "sessao-lucas": LUCAS, "sessao-outra": OUTRA };

let db: PGlite;
let links: string[];
let parear: (req: Request) => Promise<Response>;

/** roda como o servidor (service_role), como a função faz */
async function servidor<T>(fn: () => Promise<T>) {
  await db.exec("begin; set local role service_role");
  try { const r = await fn(); await db.exec("commit"); return r; } catch (e) { await db.exec("rollback"); throw e; }
}

beforeEach(async () => {
  db = await bancoDeTeste();
  await db.query("insert into auth.users (id, email) values ($1, 'lucas@exemplo.com'), ($2, 'outra@exemplo.com')", [LUCAS, OUTRA]);
  links = [];
  parear = criarParear({
    usuarioDoToken: async (t) => SESSOES[t] ?? null,
    guardar: (u, h) => servidor(async () => (await db.query<{ ok: boolean }>("select public.guardar_codigo_aparelho($1, $2) as ok", [u, h])).rows[0].ok),
    usar: (h) => servidor(async () => (await db.query<{ dono: string | null }>("select public.usar_codigo_aparelho($1) as dono", [h])).rows[0].dono),
    emailDe: async (u) => (await db.query<{ email: string }>("select email from auth.users where id = $1", [u])).rows[0]?.email ?? null,
    tokenDeEntrada: async (email) => { links.push(email); return `token-de-${email.split("@")[0]}`; },
  });
}, 30_000);

const pedir = (corpo: unknown, sessao?: string, origem = "https://lucassszymczak.github.io") =>
  parear(new Request("https://x.supabase.co/functions/v1/parear", {
    method: "POST", body: JSON.stringify(corpo),
    headers: { "Content-Type": "application/json", Origin: origem, ...(sessao ? { Authorization: `Bearer ${sessao}` } : {}) },
  }));
const gerar = async (sessao = "sessao-lucas") => (await (await pedir({ acao: "gerar" }, sessao)).json()) as { codigo: string; expira_em: string };
const usar = (codigo: string) => pedir({ acao: "usar", codigo });
const linha = async () => (await db.query<{ erros: number; gerados: number; hash: string }>("select erros, gerados, hash from public.codigos_aparelho where user_id = $1", [LUCAS])).rows[0];

describe("código do aparelho (função parear e banco)", () => {
  it("código certo: devolve o token de entrada do dono, apaga o código e não envia e-mail", async () => {
    const { codigo, expira_em } = await gerar();
    expect(codigo).toMatch(/^\d{8}$/);
    expect(Date.parse(expira_em) - Date.now()).toBeGreaterThan(4.9 * 60_000);
    expect((await linha()).hash).toBe(await sha256(codigo)); // só o hash fica guardado
    const r = await usar(`${codigo.slice(0, 4)} ${codigo.slice(4)}`); // com espaço, como na tela
    expect(r.status).toBe(200);
    expect(r.headers.get("Cache-Control")).toBe("no-store");
    expect(await r.json()).toEqual({ token_hash: "token-de-lucas" });
    expect(links).toEqual(["lucas@exemplo.com"]); // generateLink só devolve o token: não manda e-mail
    expect(await linha()).toBeUndefined();
  });

  it("código errado: 401 com a mesma mensagem, e conta um erro no código que está valendo", async () => {
    const { codigo } = await gerar();
    const errado = codigo === "00000000" ? "11111111" : "00000000";
    const r = await usar(errado);
    expect(r.status).toBe(401);
    expect(await r.json()).toEqual({ erro: ERRO_CODIGO });
    expect((await linha()).erros).toBe(1);
    expect((await usar(codigo)).status).toBe(200); // ainda vale
  });

  it("código vencido: 401 com a mesma mensagem", async () => {
    const { codigo } = await gerar();
    await db.query("update public.codigos_aparelho set expira_em = now() - interval '1 second'");
    const r = await usar(codigo);
    expect(r.status).toBe(401);
    expect(await r.json()).toEqual({ erro: ERRO_CODIGO });
    expect(links).toEqual([]);
  });

  it("usado duas vezes: a segunda dá 401 com a mesma mensagem", async () => {
    const { codigo } = await gerar();
    expect((await usar(codigo)).status).toBe(200);
    const r = await usar(codigo);
    expect(r.status).toBe(401);
    expect(await r.json()).toEqual({ erro: ERRO_CODIGO });
  });

  it("5 erros seguidos: o código morre, mesmo o certo deixa de valer", async () => {
    const { codigo } = await gerar();
    const errados = ["00000001", "00000002", "00000003", "00000004", "00000005"].filter((c) => c !== codigo).slice(0, 5);
    for (const e of errados) expect((await usar(e)).status).toBe(401);
    expect((await linha()).erros).toBe(5);
    expect((await usar(codigo)).status).toBe(401);
    // um código novo zera os erros
    const novo = await gerar();
    expect((await usar(novo.codigo)).status).toBe(200);
  });

  it("gerar sem estar conectado: 401, e nada é guardado", async () => {
    const r = await pedir({ acao: "gerar" });
    expect(r.status).toBe(401);
    expect((await pedir({ acao: "gerar" }, "sessao-falsa")).status).toBe(401);
    expect(await linha()).toBeUndefined();
  });

  it("um código por pessoa: gerar outro anula o anterior; o código de um não entra na conta do outro", async () => {
    const a = await gerar();
    const b = await gerar();
    if (a.codigo !== b.codigo) expect((await usar(a.codigo)).status).toBe(401);
    const outra = await gerar("sessao-outra");
    expect(await (await usar(outra.codigo)).json()).toEqual({ token_hash: "token-de-outra" });
  });

  it("mais de 10 códigos na hora: 429; depois de 1 hora, volta a gerar", async () => {
    for (let i = 0; i < 10; i++) expect((await pedir({ acao: "gerar" }, "sessao-lucas")).status).toBe(200);
    expect((await pedir({ acao: "gerar" }, "sessao-lucas")).status).toBe(429);
    await db.query("update public.codigos_aparelho set desde = now() - interval '61 minutes'");
    expect((await pedir({ acao: "gerar" }, "sessao-lucas")).status).toBe(200);
    expect((await linha()).gerados).toBe(1);
  });

  it("usar aceita só 8 algarismos", async () => {
    for (const c of ["1234567", "123456789", "abcdefgh", 12345678, ""]) expect((await pedir({ acao: "usar", codigo: c })).status).toBe(400);
  });

  it("CORS só para o site do Cerne e o endereço local, com resposta ao OPTIONS", async () => {
    const op = await parear(new Request("https://x/parear", { method: "OPTIONS", headers: { Origin: "http://localhost:5173" } }));
    expect(op.status).toBe(204);
    expect(op.headers.get("Access-Control-Allow-Origin")).toBe("http://localhost:5173");
    const fora = await pedir({ acao: "gerar" }, "sessao-lucas", "https://outro.site");
    expect(fora.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("o app (anon e authenticated) não lê a tabela nem chama as funções do banco", async () => {
    await gerar();
    for (const uid of [null, LUCAS]) {
      await expect(como(db, uid, (tx) => tx.query("select * from public.codigos_aparelho"))).rejects.toThrow();
      await expect(como(db, uid, (tx) => tx.query("select public.usar_codigo_aparelho('x')"))).rejects.toThrow();
      await expect(como(db, uid, (tx) => tx.query("select public.guardar_codigo_aparelho($1, $2)", [LUCAS, "a".repeat(64)]))).rejects.toThrow();
    }
  });
});

describe("sorteio e limpeza do código", () => {
  it("descarta os bytes de 250 a 255 (sem viés) e sempre dá 8 algarismos", () => {
    const fila = [255, 250, 251, 3, 252, 13, 249, 0, 10, 99, 254, 7, 100];
    let i = 0;
    const bytes = (n: number) => Uint8Array.from({ length: n }, () => fila[i++ % fila.length]);
    expect(sortearCodigo(bytes)).toBe("33900970");
    const contagem = Array(10).fill(0);
    for (let k = 0; k < 2000; k++) for (const d of sortearCodigo()) contagem[+d]++;
    for (const c of contagem) expect(c).toBeGreaterThan(1300); // 1600 esperado em cada algarismo
  });
  it("aceita espaço e traço ao colar", () => {
    expect(limparCodigo("4821 7396")).toBe("48217396");
    expect(limparCodigo("4821-7396")).toBe("48217396");
    expect(limparCodigo("4821 739")).toBeNull();
  });
});
