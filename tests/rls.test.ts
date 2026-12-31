// @vitest-environment node
// Critério 3: com dois usuários sintéticos, um não lê nem grava os dados do outro,
// em todas as tabelas. Também cobre o critério 5 (Top 3 único e no máximo 3 projetos
// ativos) e o "vence o mais recente" da sincronização.
import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { bancoDeTeste, como } from "./db";
import { TABELAS } from "../src/dados/tabelas";

/** Tabelas só do servidor, que nem entram no app (nem na sincronização): ninguém do app lê ou grava. */
const FORA_DO_APP = ["codigos_aparelho"];
const ANA = "00000000-0000-4000-8000-00000000000a";
const BETO = "00000000-0000-4000-8000-00000000000b";

/** id previsível por usuário e tabela, para montar as chaves estrangeiras. */
const id = (u: string, n: number) => u.slice(0, 24) + u.slice(-1) + n.toString(16).padStart(11, "0");

/** Uma linha mínima e válida de cada tabela, na ordem das chaves estrangeiras. */
function linhas(u: string): Array<[string, Record<string, unknown>]> {
  return [
    ["temporadas", { id: id(u, 1), numero: 1, inicio: "2027-01-03", fim: "2027-03-27" }],
    ["marcos", { id: id(u, 2), temporada_id: id(u, 1), semana: 4, rodadas_necessarias: 3, recompensa: "+100 ouro" }],
    ["projetos", { id: id(u, 3), nome: "Projeto", status: "fila" }],
    ["fases", { id: id(u, 4), projeto_id: id(u, 3), ordem: 1, titulo: "Fase 1" }],
    ["contas", { id: id(u, 25), nome: "Aluguel", dia_vencimento: 10 }],
    ["missoes", { id: id(u, 5), titulo: "Missão" }],
    ["notas", { id: id(u, 26), titulo: "Bilhete", missao_id: id(u, 5) }],
    ["combos", { id: id(u, 6), nome: "Manhã", periodo: "manha" }],
    ["rotinas", { id: id(u, 7), nome: "Oração", area: "fe", versao_completa: "a oração", versao_minima: "5 min" }],
    ["treinos_apex", { id: id(u, 27), apex_id: "w-" + u.slice(-1), data: "2027-01-04", modalidade: "corrida", duracao_s: 1800, conta_xp: true }],
    ["rotinas_versoes", { id: id(u, 21), rotina_id: id(u, 7), vale_de: "2027-01-04", area: "fe", conta_para_o_dia: false, ativa: true }],
    ["metas", { id: id(u, 22), ano: 2027, area: "corpo", titulo: "Treinar 150 vezes", contagem: "rotina_dias", rotina_id: id(u, 7), alvo: 150 }],
    ["metas_temporada", { id: id(u, 23), temporada_id: id(u, 1), meta_id: id(u, 22) }],
    ["rotinas_registro", { id: id(u, 8), rotina_id: id(u, 7), data: "2027-01-04", versao: "completa" }],
    ["blocos_foco", { id: id(u, 9), inicio: "2027-01-04T12:00:00Z", termino_previsto: "2027-01-04T13:30:00Z", duracao: 90, area: "trabalho" }],
    ["paginas", { id: id(u, 10), data: "2027-01-04", texto: "segredo" }],
    ["checkins", { id: id(u, 11), data: "2027-01-04", humor: 4, energia: 3 }],
    ["coringas", { id: id(u, 12), data_coberta: "2027-01-05" }],
    ["loja_itens", { id: id(u, 13), nome: "Café especial", preco: 50 }],
    ["baus", { id: id(u, 14), rodada: "2027-01-03", premio: "cupom" }],
    ["resgates", { id: id(u, 15), item_id: id(u, 13), preco_pago: 25 }],
    ["cupons", { id: id(u, 16), bau_id: id(u, 14), valido_ate: "2027-03-27" }],
    ["conquistas", { id: id(u, 17), chave: "marco-4-t1", nome: "Marco 4" }],
    ["rituais", { id: id(u, 18), tipo: "abertura", chave: "2027-01-04" }],
    ["plantios", { id: id(u, 19), temporada_id: id(u, 1), rodada: "2027-01-03", especie: "araucaria", variacao: 7 }],
    ["tokens_captura", { id: id(u, 20), hash: (u.slice(-1) === "a" ? "a" : "b").repeat(64) }],
    ["preferencias", { id: u }],
    ["dinheiro_meses", { id: id(u, 24), mes: "2027-01-01", guardado: 500 }],
    ["push_inscricoes", { id: id(u, 28), endpoint: "https://web.push.apple.com/" + u, p256dh: "p", auth: "a", aparelho: "iPhone" }],
    ["tokens_agenda", { id: id(u, 29), hash: (u.slice(-1) === "a" ? "c" : "d").repeat(64) }],
  ];
}

async function inserir(db: PGlite, tabela: string, linha: Record<string, unknown>) {
  const cols = Object.keys(linha);
  const sql = `insert into public.${tabela} (${cols.join(",")}) values (${cols.map((_, i) => "$" + (i + 1)).join(",")})`;
  await db.query(sql, Object.values(linha));
}

let db: PGlite;

beforeAll(async () => {
  db = await bancoDeTeste();
  await db.query("insert into auth.users (id, email) values ($1, 'ana@teste'), ($2, 'beto@teste')", [ANA, BETO]);
  for (const u of [ANA, BETO]) {
    await como(db, u, async () => {
      for (const [t, l] of linhas(u)) await inserir(db, t, l);
    });
  }
}, 60_000);

describe("RLS: só o dono lê e grava", () => {
  it("a lista de tabelas do app é a mesma do banco", async () => {
    const r = await db.query<{ tablename: string }>(
      "select tablename from pg_tables where schemaname = 'public' order by 1",
    );
    expect(r.rows.map((x) => x.tablename)).toEqual([...TABELAS, ...FORA_DO_APP].sort());
  });

  it("todas as tabelas têm RLS ligado e forçado", async () => {
    const r = await db.query<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>(
      `select relname, relrowsecurity, relforcerowsecurity from pg_class
       where relnamespace = 'public'::regnamespace and relkind = 'r'`,
    );
    expect(r.rows.length).toBe(TABELAS.length + FORA_DO_APP.length);
    for (const x of r.rows) expect([x.relname, x.relrowsecurity, x.relforcerowsecurity]).toEqual([x.relname, true, true]);
  });

  for (const tabela of linhas(ANA).map(([t]) => t)) {
    describe(tabela, () => {
      it("cada um vê só as próprias linhas", async () => {
        for (const u of [ANA, BETO]) {
          const r = await como(db, u, () => db.query<{ user_id: string }>(`select user_id from public.${tabela}`));
          expect(r.rows.length).toBe(1);
          expect(r.rows[0].user_id).toBe(u);
        }
      });

      it("não altera nem apaga linha do outro", async () => {
        const alvo = linhas(BETO).find(([t]) => t === tabela)![1].id;
        await como(db, ANA, async () => {
          const up = await db.query(`update public.${tabela} set atualizado_em = now() where id = $1`, [alvo]);
          expect(up.affectedRows ?? 0).toBe(0);
          const del = await db.query(`delete from public.${tabela} where id = $1`, [alvo]);
          expect(del.affectedRows ?? 0).toBe(0);
        });
        const r = await como(db, BETO, () => db.query(`select 1 from public.${tabela} where id = $1`, [alvo]));
        expect(r.rows.length).toBe(1);
      });

      it("não grava linha em nome do outro", async () => {
        const base = linhas(ANA).find(([t]) => t === tabela)![1];
        const novo = { ...base, id: tabela === "preferencias" ? BETO : id(ANA, 0xfff), user_id: BETO };
        await expect(como(db, ANA, () => inserir(db, tabela, novo))).rejects.toThrow(/row-level security/);
      });

      it("visitante sem login não lê nada", async () => {
        await expect(como(db, null, () => db.query(`select * from public.${tabela}`))).rejects.toThrow(/permission denied/);
      });
    });
  }

  it("user_id não pode ser trocado para o outro", async () => {
    await expect(
      como(db, ANA, () => db.query("update public.missoes set user_id = $1 where id = $2", [BETO, id(ANA, 5)])),
    ).rejects.toThrow();
  });
});

describe("Critério 5: regras garantidas pelo banco", () => {
  it("uma única posição 1, 2 e 3 por dia", async () => {
    const m = (n: number, pos: number, data = "2027-01-04") => ({
      id: id(ANA, 0x100 + n), titulo: "M" + n, status: "aberta", data_planejada: data, posicao_top3: pos,
    });
    await como(db, ANA, () => inserir(db, "missoes", m(1, 1)));
    await expect(como(db, ANA, () => inserir(db, "missoes", m(2, 1)))).rejects.toThrow(/missoes_top3_unico/);
    await como(db, ANA, () => inserir(db, "missoes", m(3, 2)));
    await como(db, ANA, () => inserir(db, "missoes", m(4, 1, "2027-01-05"))); // outro dia pode
    await como(db, BETO, () => inserir(db, "missoes", { ...m(5, 1), id: id(BETO, 0x105) })); // outro usuário pode
    await expect(como(db, ANA, () => inserir(db, "missoes", m(6, 4)))).rejects.toThrow();
  });

  it("no máximo 3 projetos ativos, com explicação", async () => {
    const p = (n: number) => ({
      id: id(ANA, 0x200 + n), nome: "P" + n, status: "ativo", area: "trabalho", objetivo: "o", data_fim: "2027-02-01",
      entrega_minima: "e", primeira_acao: "a",
    });
    for (const n of [1, 2, 3]) await como(db, ANA, () => inserir(db, "projetos", p(n)));
    await expect(como(db, ANA, () => inserir(db, "projetos", p(4)))).rejects.toThrow(/3 projetos ativos/);
    // ativar um da fila também bloqueia
    await expect(
      como(db, ANA, () => db.query("update public.projetos set status = 'ativo', area = 'lazer', objetivo = 'o', data_fim = '2027-02-01', entrega_minima = 'e', primeira_acao = 'a', atualizado_em = now() + interval '1 s' where id = $1", [id(ANA, 3)])),
    ).rejects.toThrow(/3 projetos ativos/);
    // arquivar libera a vaga
    await como(db, ANA, () => db.query("update public.projetos set status = 'arquivado', atualizado_em = now() + interval '1 s' where id = $1", [id(ANA, 0x201)]));
    await como(db, ANA, () => inserir(db, "projetos", p(4)));
    // o limite é por usuário
    await como(db, BETO, () => inserir(db, "projetos", { ...p(9), id: id(BETO, 0x209) }));
  });

  it("no máximo 3 metas de foco por temporada, com explicação", async () => {
    const meta = (n: number) => ({ id: id(ANA, 0x300 + n), ano: 2027, area: "trabalho", titulo: "M" + n, contagem: "manual", alvo: 10 });
    for (const n of [1, 2, 3]) await como(db, ANA, () => inserir(db, "metas", meta(n)));
    // a Ana já tem 1 meta de foco (id 23): cabem mais 2
    for (const n of [1, 2]) await como(db, ANA, () => inserir(db, "metas_temporada", { id: id(ANA, 0x310 + n), temporada_id: id(ANA, 1), meta_id: id(ANA, 0x300 + n) }));
    await expect(como(db, ANA, () => inserir(db, "metas_temporada", { id: id(ANA, 0x313), temporada_id: id(ANA, 1), meta_id: id(ANA, 0x303) })))
      .rejects.toThrow(/3 metas de foco/);
  });

  it("dinheiro: um lançamento por mês, sempre no dia 1, nunca negativo", async () => {
    await expect(como(db, ANA, () => inserir(db, "dinheiro_meses", { id: id(ANA, 0x400), mes: "2027-01-01", guardado: 10 }))).rejects.toThrow();
    await expect(como(db, ANA, () => inserir(db, "dinheiro_meses", { id: id(ANA, 0x401), mes: "2027-02-15", guardado: 10 }))).rejects.toThrow();
    await expect(como(db, ANA, () => inserir(db, "dinheiro_meses", { id: id(ANA, 0x402), mes: "2027-02-01", guardado: -1 }))).rejects.toThrow();
  });

  it("projeto ativo só nasce com a largada completa", async () => {
    await expect(
      como(db, BETO, () => inserir(db, "projetos", { id: id(BETO, 0x300), nome: "X", status: "ativo", area: "corpo" })),
    ).rejects.toThrow();
  });
});

describe("Sincronização: vence o mais recente", () => {
  it("uma alteração mais antiga que a do banco é ignorada, sem erro", async () => {
    const mid = id(ANA, 0x400);
    await como(db, ANA, () => inserir(db, "missoes", { id: mid, titulo: "nova", atualizado_em: "2027-01-04T10:00:00Z" }));
    const upsert = (titulo: string, em: string) =>
      como(db, ANA, () =>
        db.query(
          `insert into public.missoes (id, titulo, atualizado_em) values ($1, $2, $3)
           on conflict (id) do update set titulo = excluded.titulo, atualizado_em = excluded.atualizado_em`,
          [mid, titulo, em],
        ),
      );
    await upsert("do computador", "2027-01-04T10:05:00Z");
    await upsert("do celular, offline e mais antiga", "2027-01-04T10:02:00Z");
    const r = await como(db, ANA, () => db.query<{ titulo: string }>("select titulo from public.missoes where id = $1", [mid]));
    expect(r.rows[0].titulo).toBe("do computador");
  });
});

describe("Token de captura", () => {
  it("guarda só um hash SHA-256 e revogado não volta", async () => {
    await expect(como(db, ANA, () => inserir(db, "tokens_captura", { id: id(ANA, 0x500), hash: "token-em-texto" }))).rejects.toThrow();
    const t = id(ANA, 20);
    await como(db, ANA, () => db.query("update public.tokens_captura set revogado_em = now(), atualizado_em = now() + interval '1 s' where id = $1", [t]));
    await expect(
      como(db, ANA, () => db.query("update public.tokens_captura set revogado_em = null, atualizado_em = now() + interval '2 s' where id = $1", [t])),
    ).rejects.toThrow(/revogado/);
  });
});

describe("Janela 1: regras garantidas pelo banco", () => {
  it("avisos_enviados: o dono lê, mas não grava nem apaga", async () => {
    await db.query("insert into public.avisos_enviados (user_id, chave) values ($1, 'fixo:fechamento:2027-01-20'), ($2, 'fixo:fechamento:2027-01-20')", [ANA, BETO]);
    const r = await como(db, ANA, () => db.query<{ user_id: string }>("select user_id from public.avisos_enviados"));
    expect(r.rows.map((x) => x.user_id)).toEqual([ANA]);
    await expect(como(db, ANA, () => db.query("insert into public.avisos_enviados (user_id, chave) values ($1, 'x')", [ANA]))).rejects.toThrow(/permission denied/);
    const del = await como(db, ANA, () => db.query("delete from public.avisos_enviados").catch((e) => e));
    expect(String(del)).toMatch(/permission denied/);
    await expect(como(db, null, () => db.query("select * from public.avisos_enviados"))).rejects.toThrow(/permission denied/);
  });

  it("a mesma chave de aviso não entra duas vezes", async () => {
    await expect(db.query("insert into public.avisos_enviados (user_id, chave) values ($1, 'fixo:fechamento:2027-01-20')", [ANA])).rejects.toThrow(/duplicate key/);
  });

  it("uma missão de conta por mês, e a competência é sempre o dia 1", async () => {
    const m = (n: number, comp: string) => ({ id: id(ANA, 0x600 + n), titulo: "Pagar Aluguel", status: "aberta", origem: "recorrente", conta_id: id(ANA, 25), competencia: comp });
    await como(db, ANA, () => inserir(db, "missoes", m(1, "2027-02-01")));
    await expect(como(db, ANA, () => inserir(db, "missoes", m(2, "2027-02-01")))).rejects.toThrow(/missoes_conta_competencia/);
    await expect(como(db, ANA, () => inserir(db, "missoes", m(3, "2027-03-15")))).rejects.toThrow();
    await como(db, ANA, () => inserir(db, "missoes", m(4, "2027-03-01")));
  });

  it("conta paga alguma vez não se apaga; sem pagamento, apaga e a missão fica", async () => {
    await como(db, ANA, () => db.query("update public.missoes set status = 'feita', feita_em = now(), atualizado_em = now() + interval '1 s' where id = $1", [id(ANA, 0x601)]));
    await expect(como(db, ANA, () => db.query("delete from public.contas where id = $1", [id(ANA, 25)]))).rejects.toThrow(/pausada, não apagada/);
    const c = id(ANA, 0x700);
    await como(db, ANA, () => inserir(db, "contas", { id: c, nome: "Internet", dia_vencimento: 31 }));
    await como(db, ANA, () => inserir(db, "missoes", { id: id(ANA, 0x701), titulo: "Pagar Internet", status: "aberta", conta_id: c, competencia: "2027-02-01" }));
    await como(db, ANA, () => db.query("delete from public.contas where id = $1", [c]));
    const r = await como(db, ANA, () => db.query<{ conta_id: string | null }>("select conta_id from public.missoes where id = $1", [id(ANA, 0x701)]));
    expect(r.rows).toEqual([{ conta_id: null }]);
  });

  it("treino do Apex: conta_xp e data nunca mudam depois da importação", async () => {
    await expect(como(db, ANA, () => db.query("update public.treinos_apex set conta_xp = false, atualizado_em = now() + interval '1 s' where id = $1", [id(ANA, 27)]))).rejects.toThrow(/não mudam/);
    await expect(como(db, ANA, () => db.query("update public.treinos_apex set data = '2027-01-05', atualizado_em = now() + interval '1 s' where id = $1", [id(ANA, 27)]))).rejects.toThrow(/não mudam/);
    await como(db, ANA, () => db.query("update public.treinos_apex set marcou_rotina = true, atualizado_em = now() + interval '1 s' where id = $1", [id(ANA, 27)]));
    await expect(como(db, ANA, () => inserir(db, "treinos_apex", { id: id(ANA, 0x800), apex_id: "w-a", data: "2027-01-04", modalidade: "corrida", duracao_s: 60, conta_xp: false }))).rejects.toThrow(/duplicate key/);
  });

  it("bilhete com hora precisa de dia; cor só das quatro", async () => {
    await expect(como(db, ANA, () => inserir(db, "notas", { id: id(ANA, 0x900), titulo: "x", hora: "14:00" }))).rejects.toThrow();
    await expect(como(db, ANA, () => inserir(db, "notas", { id: id(ANA, 0x901), titulo: "x", cor: "rosa" }))).rejects.toThrow();
  });

  it("link da agenda: só o hash, e revogado não volta", async () => {
    await expect(como(db, ANA, () => inserir(db, "tokens_agenda", { id: id(ANA, 0xa00), hash: "texto" }))).rejects.toThrow();
    const t = id(ANA, 29);
    await como(db, ANA, () => db.query("update public.tokens_agenda set revogado_em = now(), atualizado_em = now() + interval '1 s' where id = $1", [t]));
    await expect(como(db, ANA, () => db.query("update public.tokens_agenda set revogado_em = null, atualizado_em = now() + interval '2 s' where id = $1", [t]))).rejects.toThrow(/não volta/);
  });

  it("preferências novas têm os padrões do documento", async () => {
    const r = await como(db, ANA, () => db.query<Record<string, unknown>>("select avisos, antecedencia_padrao_min, apex_ativo from public.preferencias"));
    expect(r.rows[0]).toEqual({
      avisos: { abertura: { ligado: true, hora: "07:00" }, fechamento: { ligado: true, hora: "19:00" }, rodada: { ligado: true, hora: "12:00" }, mes: { ligado: true, hora: "12:00" } },
      antecedencia_padrao_min: 10,
      apex_ativo: false,
    });
  });
});
