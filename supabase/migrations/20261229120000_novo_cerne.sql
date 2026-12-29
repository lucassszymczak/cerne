-- Novo Cerne (Etapa 1): versão do app e da agenda, dia difícil, duração do compromisso
-- e a nota de vida por área. Tudo aditivo: nada que existe muda de significado.

alter table public.preferencias
  add column versao_app text not null default 'antigo' check (versao_app in ('antigo', 'novo')),
  add column versao_agenda text not null default 'antiga' check (versao_agenda in ('antiga', 'nova')),
  add column dia_dificil date;

-- Compromisso é missão com dia e hora; sem duração, aparece com 30 minutos.
alter table public.missoes
  add column duracao_min smallint check (duracao_min between 5 and 1440);

-- Nota de vida: de 1 a 10, uma por área e por mês (id = idDe(userId, "vida", mes, area)).
create table public.avaliacoes_vida (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  mes date not null check (extract(day from mes) = 1),
  area public.area not null,
  nota smallint not null check (nota between 1 and 10),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, mes, area)
);

-- As mesmas regras das outras tabelas: vence o mais recente, só o dono, Realtime.
create trigger avaliacoes_vida_lww before update on public.avaliacoes_vida
  for each row execute function public.vence_mais_recente();
alter table public.avaliacoes_vida add column sincronizado_em timestamptz not null default now();
create trigger avaliacoes_vida_recebido before insert or update on public.avaliacoes_vida
  for each row execute function public.marcar_recebido();
create index avaliacoes_vida_sync on public.avaliacoes_vida (user_id, sincronizado_em);
alter table public.avaliacoes_vida enable row level security;
alter table public.avaliacoes_vida force row level security;
create policy so_o_dono on public.avaliacoes_vida for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.avaliacoes_vida to authenticated;
revoke all on public.avaliacoes_vida from anon;
alter publication supabase_realtime add table public.avaliacoes_vida;
