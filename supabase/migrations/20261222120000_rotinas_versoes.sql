-- Etapa 7: cada dia conta pela regra da rotina que valia naquele dia.
create table public.rotinas_versoes (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  rotina_id uuid not null references public.rotinas on delete cascade,
  vale_de date not null,
  area public.area not null,
  quantidade_completa numeric,
  quantidade_minima numeric,
  unidade text check (unidade in ('paginas', 'min', 'km', 'vezes')),
  conta_para_o_dia boolean not null,
  combo_id uuid references public.combos on delete set null,
  ordem_no_combo smallint,
  ativa boolean not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (rotina_id, vale_de),
  check ((unidade is null) = (quantidade_completa is null and quantidade_minima is null))
);

-- As mesmas regras das outras tabelas: vence o mais recente, só o dono, Realtime.
create trigger rotinas_versoes_lww before update on public.rotinas_versoes
  for each row execute function public.vence_mais_recente();
alter table public.rotinas_versoes add column sincronizado_em timestamptz not null default now();
create trigger rotinas_versoes_recebido before insert or update on public.rotinas_versoes
  for each row execute function public.marcar_recebido();
create index rotinas_versoes_sync on public.rotinas_versoes (user_id, sincronizado_em);
alter table public.rotinas_versoes enable row level security;
alter table public.rotinas_versoes force row level security;
create policy so_o_dono on public.rotinas_versoes for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.rotinas_versoes to authenticated;
revoke all on public.rotinas_versoes from anon;
alter publication supabase_realtime add table public.rotinas_versoes;

-- Versão inicial de cada rotina que já existe: vale desde o dia em que ela foi criada
-- (ou desde o primeiro registro, se for mais antigo).
insert into public.rotinas_versoes (id, user_id, rotina_id, vale_de, area, quantidade_completa,
  quantidade_minima, unidade, conta_para_o_dia, combo_id, ordem_no_combo, ativa)
select gen_random_uuid(), r.user_id, r.id,
  least((r.criado_em at time zone 'America/Sao_Paulo')::date,
        coalesce((select min(g.data) from public.rotinas_registro g where g.rotina_id = r.id), 'infinity'::date)),
  r.area, r.quantidade_completa, r.quantidade_minima, r.unidade, r.conta_para_o_dia,
  r.combo_id, r.ordem_no_combo, r.ativa
from public.rotinas r;
