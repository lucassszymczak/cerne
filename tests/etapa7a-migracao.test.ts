// @vitest-environment node
// Etapa 7a: a migração das versões cria a versão inicial de cada rotina que já existe,
// valendo desde a criação ou desde o primeiro registro, se for mais antigo.
import { describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const U = "00000000-0000-4000-8000-00000000000a";

describe("migração rotinas_versoes", () => {
  it("cria a versão inicial das rotinas que já existem, com os campos que contam", async () => {
    const db = new PGlite();
    await db.exec(readFileSync(join(raiz, "tests/supabase-shim.sql"), "utf8"));
    const pasta = join(raiz, "supabase/migrations");
    const [mvp, ...resto] = readdirSync(pasta).filter((f) => f.endsWith(".sql")).sort();
    await db.exec(readFileSync(join(pasta, mvp), "utf8"));
    await db.exec(`insert into auth.users (id) values ('${U}') on conflict do nothing`).catch(() => undefined);
    await db.query(`insert into public.rotinas (id, user_id, nome, area, versao_completa, versao_minima, quantidade_completa, quantidade_minima, unidade, conta_para_o_dia, ativa, criado_em)
      values ('10000000-0000-4000-8000-000000000001', $1, 'Leitura', 'conhecimento', '20 páginas', '2 páginas', 20, 2, 'paginas', true, true, '2027-01-05T15:00:00Z'),
             ('10000000-0000-4000-8000-000000000002', $1, 'Oração', 'fe', 'a oração', '5 min', null, null, null, false, false, '2027-01-02T02:00:00Z')`, [U]);
    await db.query(`insert into public.rotinas_registro (id, user_id, rotina_id, data, versao, quantidade)
      values ('20000000-0000-4000-8000-000000000001', $1, '10000000-0000-4000-8000-000000000001', '2027-01-03', 'completa', 20)`, [U]);
    for (const f of resto) await db.exec(readFileSync(join(pasta, f), "utf8"));
    const { rows } = await db.query<Record<string, unknown>>(`select rotina_id, vale_de::text, area::text, quantidade_minima::float, unidade, conta_para_o_dia, ativa
      from public.rotinas_versoes order by rotina_id`);
    expect(rows).toEqual([
      { rotina_id: "10000000-0000-4000-8000-000000000001", vale_de: "2027-01-03", area: "conhecimento", quantidade_minima: 2, unidade: "paginas", conta_para_o_dia: true, ativa: true },
      // criada às 23:00 de 01/01 em São Paulo
      { rotina_id: "10000000-0000-4000-8000-000000000002", vale_de: "2027-01-01", area: "fe", quantidade_minima: null, unidade: null, conta_para_o_dia: false, ativa: false },
    ]);
  });
});
