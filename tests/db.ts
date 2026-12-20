// Postgres local (PGlite) com as migrações do Supabase aplicadas, para testes.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));

export async function bancoDeTeste() {
  const db = new PGlite();
  await db.exec(readFileSync(join(raiz, "tests/supabase-shim.sql"), "utf8"));
  const pasta = join(raiz, "supabase/migrations");
  for (const f of readdirSync(pasta).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(join(pasta, f), "utf8"));
  }
  return db;
}

/** Roda `fn` como o usuário logado `uid` (papel authenticated), numa transação. */
export async function como<T>(db: PGlite, uid: string | null, fn: (tx: PGlite) => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    if (uid) {
      await db.query("select set_config('request.jwt.claim.sub', $1, true)", [uid]);
      await db.exec("set local role authenticated");
    } else {
      await db.exec("set local role anon");
    }
    const r = await fn(db);
    await db.exec("commit");
    return r;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}
