-- Janela 1: avisos, mural, contas do mês e treinos do Apex. Tudo aditivo:
-- nenhuma coluna existente muda de significado e nenhum registro passado é alterado.
-- O agendamento da função `avisos` e o cofre ficam em 20261224180100_janela1_avisos.sql.

-- ---------------------------------------------------------------------------
-- Contas do mês (antes de missoes, que aponta para elas)
-- ---------------------------------------------------------------------------
create table public.contas (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nome text not null check (char_length(nome) between 1 and 60),
  dia_vencimento smallint not null check (dia_vencimento between 1 and 31),
  valor numeric(12, 2) check (valor >= 0),
  avisar_dias smallint not null default 2 check (avisar_dias between 0 and 10),
  hora_aviso time not null default '09:00',
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Campos novos
-- ---------------------------------------------------------------------------
alter table public.missoes
  add column lembrar_em timestamptz,
  add column antecedencia_min smallint check (antecedencia_min between 0 and 120),
  add column conta_id uuid references public.contas on delete set null,
  add column competencia date check (extract(day from competencia) = 1);

-- Uma missão "Pagar …" por conta e por mês.
create unique index missoes_conta_competencia on public.missoes (user_id, conta_id, competencia)
  where conta_id is not null;
-- A função `avisos` procura o que venceu nos últimos 30 minutos.
create index missoes_lembrar on public.missoes (lembrar_em) where lembrar_em is not null;

alter table public.preferencias
  add column avisos jsonb not null default '{
    "abertura":   {"ligado": true, "hora": "07:00"},
    "fechamento": {"ligado": true, "hora": "19:00"},
    "rodada":     {"ligado": true, "hora": "12:00"},
    "mes":        {"ligado": true, "hora": "12:00"}
  }' check (jsonb_typeof(avisos) = 'object'),
  add column antecedencia_padrao_min smallint not null default 10 check (antecedencia_padrao_min between 0 and 120),
  add column apex_ativo boolean not null default false,
  add column apex_rotina_id uuid references public.rotinas on delete set null,
  add column apex_desde date,
  add column apex_ultima_busca timestamptz;

-- ---------------------------------------------------------------------------
-- Tabelas novas que vão ao aparelho
-- ---------------------------------------------------------------------------
create table public.notas (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 120),
  texto text check (char_length(texto) <= 1000),
  cor text not null default 'amarelo' check (cor in ('amarelo', 'kraft', 'azul', 'salvia')),
  area public.area,
  data date,
  hora time,
  lembrar_em timestamptz,
  antecedencia_min smallint check (antecedencia_min between 0 and 120),
  fixada boolean not null default false,
  posicao smallint not null default 0,
  missao_id uuid references public.missoes on delete set null,
  arquivada boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (hora is null or data is not null)
);
create index notas_lembrar on public.notas (lembrar_em) where lembrar_em is not null;

create table public.treinos_apex (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  apex_id text not null check (char_length(apex_id) between 1 and 100),
  data date not null,
  modalidade text not null check (modalidade in ('corrida', 'bike', 'natacao', 'outro')),
  duracao_s integer not null check (duracao_s >= 0),
  distancia_km numeric(7, 2) check (distancia_km >= 0),
  conta_xp boolean not null,
  rotina_id uuid references public.rotinas on delete set null,
  marcou_rotina boolean not null default false,
  importado_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, apex_id)
);

-- Decidido na importação e nunca recalculado.
create function public.treino_xp_imutavel() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.conta_xp is distinct from old.conta_xp
     or new.data is distinct from old.data
     or new.importado_em is distinct from old.importado_em then
    raise exception 'conta_xp, data e importado_em não mudam depois da importação'
      using errcode = '42501';
  end if;
  return new;
end $$;

create table public.push_inscricoes (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://'),
  p256dh text not null,
  auth text not null,
  aparelho text not null check (char_length(aparelho) between 1 and 40),
  falhas smallint not null default 0,
  ultimo_envio_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Tabelas só do servidor
-- ---------------------------------------------------------------------------
-- Cada aviso enviado, para nunca repetir. Só o servidor grava; o dono só lê.
create table public.avisos_enviados (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  chave text not null check (char_length(chave) between 1 and 200),
  enviado_em timestamptz not null default now(),
  unique (user_id, chave)
);
alter table public.avisos_enviados enable row level security;
alter table public.avisos_enviados force row level security;
create policy dono_le on public.avisos_enviados for select to authenticated
  using (user_id = (select auth.uid()));
grant select on public.avisos_enviados to authenticated;
revoke all on public.avisos_enviados from anon;

-- Link da Agenda no iPhone: igual a tokens_captura (só o hash), com o limite de chamadas.
create table public.tokens_agenda (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  hash text not null unique check (hash ~ '^[0-9a-f]{64}$'), -- SHA-256 em hexadecimal
  revogado_em timestamptz,
  janela_inicio timestamptz,
  contagem integer not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- As mesmas regras das outras tabelas: vence o mais recente, só o dono, Realtime.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['contas', 'notas', 'treinos_apex', 'push_inscricoes', 'tokens_agenda'] loop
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
    if t <> 'tokens_agenda' then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Depois do "_lww" (ordem alfabética).
create trigger treinos_apex_zimutavel before update on public.treinos_apex
  for each row execute function public.treino_xp_imutavel();

-- Um link revogado não volta a valer, e o hash não muda (a mesma regra da captura).
create trigger tokens_agenda_imutavel before update on public.tokens_agenda
  for each row execute function public.token_imutavel();

-- Conta que já teve missão concluída não se apaga: só pausa.
create function public.conta_apagavel() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.missoes where conta_id = old.id and status = 'feita') then
    raise exception 'Esta conta já foi paga alguma vez: ela pode ser pausada, não apagada.'
      using errcode = 'P0001', hint = 'conta_apagavel';
  end if;
  return old;
end $$;
create trigger contas_apagavel before delete on public.contas
  for each row execute function public.conta_apagavel();
