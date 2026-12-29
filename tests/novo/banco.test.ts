// @vitest-environment node
// Novo Cerne: a coluna preferencias.fundo aceita só os 10 fundos (ou vazio).
import { describe, expect, it } from "vitest";
import { bancoDeTeste } from "../db";

describe("preferencias.fundo", () => {
  it("aceita os slugs e vazio; recusa outro valor", async () => {
    const db = await bancoDeTeste();
    const u = "00000000-0000-4000-8000-0000000000fe";
    await db.query("insert into auth.users (id) values ($1)", [u]);
    await db.query("insert into public.preferencias (id, user_id) values ($1, $1)", [u]);
    await db.query("update public.preferencias set fundo = 'lago' where id = $1", [u]);
    await db.query("update public.preferencias set fundo = null where id = $1", [u]);
    await expect(db.query("update public.preferencias set fundo = 'praia' where id = $1", [u])).rejects.toThrow();
    const r = await db.query<{ fundo: string | null; versao_app: string }>("select fundo, versao_app from public.preferencias where id = $1", [u]);
    expect(r.rows[0]).toEqual({ fundo: null, versao_app: "antigo" });
  }, 60_000);
});
