-- Etapa 8: planner completo. Tudo aditivo: nenhuma coluna existente muda de
-- significado e nenhum registro passado é alterado.

-- ---------------------------------------------------------------------------
-- Colunas novas
-- ---------------------------------------------------------------------------
alter table public.preferencias
  add column modo_jogo boolean not null default true,
  add column nome text not null default 'Lucas' check (char_length(nome) between 1 and 40),
  add column cartoes_hoje jsonb not null default '[]' check (jsonb_typeof(cartoes_hoje) = 'array'),
  add column numeros_hoje jsonb not null default '[]' check (jsonb_typeof(numeros_hoje) = 'array'),
  add column meta_foco_min smallint not null default 90 check (meta_foco_min between 15 and 600);

-- O tipo não muda depois de criado (trava no app).
alter table public.rotinas
  add column tipo text not null default 'fazer' check (tipo in ('fazer', 'evitar'));

-- Água conta em copos.
alter table public.rotinas drop constraint rotinas_unidade_check;
alter table public.rotinas add constraint rotinas_unidade_check
  check (unidade in ('paginas', 'min', 'km', 'vezes', 'copos'));
alter table public.rotinas_versoes drop constraint rotinas_versoes_unidade_check;
alter table public.rotinas_versoes add constraint rotinas_versoes_unidade_check
  check (unidade in ('paginas', 'min', 'km', 'vezes', 'copos'));

-- No Sono: {"deitou": "23:20", "acordou": "06:30"}.
alter table public.rotinas_registro add column detalhe jsonb;

alter table public.missoes add column hora time;

-- Revisão do mês: chave = dia 1 do mês revisado (aaaa-mm-01).
alter table public.rituais drop constraint rituais_tipo_check;
alter table public.rituais add constraint rituais_tipo_check
  check (tipo in ('abertura', 'fechamento', 'rodada', 'temporada', 'mes'));

-- ---------------------------------------------------------------------------
-- Tabelas novas
-- ---------------------------------------------------------------------------
create table public.metas (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ano smallint not null check (ano between 2020 and 2100),
  area public.area not null,
  titulo text not null check (char_length(titulo) between 1 and 120),
  contagem text not null check (contagem in ('manual', 'rotina_dias', 'rotina_soma', 'foco_horas', 'dinheiro', 'projetos')),
  rotina_id uuid references public.rotinas on delete set null,
  alvo numeric not null check (alvo > 0),
  unidade text,
  progresso_manual numeric not null default 0,
  ordem smallint not null default 0,
  arquivada boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.metas_temporada (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  temporada_id uuid not null references public.temporadas on delete cascade,
  meta_id uuid not null references public.metas on delete cascade,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (temporada_id, meta_id)
);

-- No máximo 3 metas de foco por temporada, como o limite de projetos ativos.
create function public.limite_metas_temporada() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or old.temporada_id is distinct from new.temporada_id then
    perform pg_advisory_xact_lock(hashtext(new.user_id::text || '|metas'));
    if (select count(*) from public.metas_temporada
        where temporada_id = new.temporada_id and id <> new.id) >= 3 then
      raise exception 'A temporada já tem 3 metas de foco.'
        using errcode = 'P0001', hint = 'limite_metas_temporada';
    end if;
  end if;
  return new;
end $$;

alter table public.projetos add column meta_id uuid references public.metas on delete set null;

create table public.dinheiro_meses (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  mes date not null check (extract(day from mes) = 1),
  guardado numeric(12, 2) not null check (guardado >= 0),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, mes)
);

-- ---------------------------------------------------------------------------
-- As mesmas regras das outras tabelas: vence o mais recente, só o dono, Realtime.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['metas', 'metas_temporada', 'dinheiro_meses'] loop
    execute format('create trigger %I before update on public.%I
      for each row execute function public.vence_mais_recente()', t || '_lww', t);
    execute format('alter table public.%I add column sincronizado_em timestamptz not null default now()', t);
    execute format('create trigger %I before insert or update on public.%I
      for each row execute function public.marcar_recebido()', t || '_recebido', t);
    execute format('create index %I on public.%I (user_id, sincronizado_em)', t || '_sync', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy so_o_dono on public.%I for all to authenticated
      using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('alter publication supabase_realtime add table public.%I', t);
  end loop;
end $$;

-- Depois do "_lww" (ordem alfabética), como em projetos.
create trigger metas_temporada_zlimite before insert or update on public.metas_temporada
  for each row execute function public.limite_metas_temporada();
