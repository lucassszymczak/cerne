// A ponte entre a sincronização e o Supabase (REST + Realtime).
import type { SupabaseClient } from "@supabase/supabase-js";
import { ErroPermanente, type Remoto, type Sync } from "./sync";
import { TABELAS_LOCAIS } from "./local";
import type { Linha } from "./tabelas";

/** Erros do Postgres/PostgREST que não melhoram tentando de novo. */
function verificar(error: { code?: string; message: string } | null) {
  if (!error) return;
  const codigo = error.code ?? "";
  // 23xxx: regra do banco (único, chave, check); 42501: permissão; P0001: regra nossa; PGRST: pedido inválido
  if (/^(23|42|P0|22|PGRST)/.test(codigo)) throw new ErroPermanente(error.message);
  throw new Error(error.message); // rede ou servidor fora: tenta depois
}

export function remotoSupabase(sb: SupabaseClient): Remoto {
  return {
    async gravar(tabela, linhas) {
      const { error } = await sb.from(tabela).upsert(linhas, { onConflict: "id" });
      verificar(error);
    },
    async apagar(tabela, ids) {
      const { error } = await sb.from(tabela).delete().in("id", ids);
      verificar(error);
    },
    async buscarDesde(tabela, desde) {
      const todas: Linha[] = [];
      for (let de = 0; ; de += 1000) {
        let q = sb.from(tabela).select("*").order("sincronizado_em").range(de, de + 999);
        if (desde) q = q.gte("sincronizado_em", desde);
        const { data, error } = await q;
        verificar(error);
        todas.push(...((data ?? []) as Linha[]));
        if (!data || data.length < 1000) return todas;
      }
    },
    async listarIds(tabela) {
      const ids: string[] = [];
      for (let de = 0; ; de += 1000) {
        const { data, error } = await sb.from(tabela).select("id").order("id").range(de, de + 999);
        verificar(error);
        ids.push(...(data ?? []).map((x: { id: string }) => x.id));
        if (!data || data.length < 1000) return ids;
      }
    },
  };
}

/** Realtime: o que muda no outro aparelho aparece aqui em poucos segundos. */
export function escutarRealtime(sb: SupabaseClient, sync: Sync) {
  const canal = sb.channel(`cerne-${sync.userId}`);
  for (const tabela of TABELAS_LOCAIS) {
    for (const event of ["INSERT", "UPDATE"] as const) {
      canal.on(
        "postgres_changes",
        { event, schema: "public", table: tabela, filter: `user_id=eq.${sync.userId}` },
        (ev) => void sync.aplicarRemota(tabela, ev.new as Linha),
      );
    }
    // O Realtime não filtra apagamentos: chega só o id, e um id que não está aqui é ignorado.
    canal.on("postgres_changes", { event: "DELETE", schema: "public", table: tabela }, (ev) => {
      const id = (ev.old as Partial<Linha>).id;
      if (id) void sync.aplicarApagamento(tabela, id);
    });
  }
  canal.subscribe((status) => {
    // Ao (re)conectar, busca o que pode ter passado enquanto estava fora.
    if (status === "SUBSCRIBED") void sync.sincronizar();
  });
  return () => void sb.removeChannel(canal);
}
