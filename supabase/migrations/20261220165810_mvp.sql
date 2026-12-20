-- Cerne · MVP · esquema inicial
-- Etapa 0. SQL aprovado pelo Lucas em 20/12/2026.
--
-- Regras que valem para todas as tabelas:
--   * id uuid gerado no aparelho (permite criar sem internet);
--   * user_id preenchido pelo banco com o usuário logado e imutável;
--   * criado_em e atualizado_em (hora do aparelho); em conflito vence o
--     atualizado_em mais recente (gatilho "vence o mais recente");
--   * sincronizado_em (hora do servidor), preenchido pelo banco a cada gravação:
--     é por ele que o outro aparelho busca o que mudou, mesmo o que foi feito offline;
--   * RLS ligado: cada usuário só lê e grava as próprias linhas.
-- Placar, XP, níveis, ouro e a fase da árvore NÃO são guardados: saem dos registros.

create type public.area as enum (
  'trabalho', 'conhecimento', 'financas', 'corpo', 'marido', 'pai', 'fe', 'lazer'
);

-- ---------------------------------------------------------------------------
-- Funções de apoio
-- ---------------------------------------------------------------------------

-- Vence o mais recente: uma alteração mais antiga que a do banco é ignorada.
create function public.vence_mais_recente() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'user_id não pode mudar' using errcode = '42501';
  end if;
  if new.atualizado_em < old.atualizado_em then
    return null; -- ignora a alteração antiga, sem erro
  end if;
  new.criado_em := old.criado_em;
  return new;
end $$;

-- Marca a hora em que o servidor recebeu a gravação.
create function public.marcar_recebido() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.sincronizado_em := clock_timestamp();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Temporada, marcos e passe
-- ---------------------------------------------------------------------------

create table public.temporadas (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  numero smallint not null check (numero >= 1),
  inicio date not null,
  fim date not null,
  semanas_leves smallint[] not null default '{4,8}',
  pre_temporada_inicio date,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, numero),
  check (fim > inicio),
  check (extract(dow from inicio) = 0) -- começa num domingo
);

create table public.marcos (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  temporada_id uuid not null references public.temporadas on delete cascade,
  semana smallint not null check (semana in (4, 8, 12)),
  rodadas_necessarias smallint not null check (rodadas_necessarias between 1 and 12),
  recompensa text not null,
  recompensa_minima text,
  liberado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (temporada_id, semana),
  check (recompensa_minima is null or semana = 12)
);

-- ---------------------------------------------------------------------------
-- Projetos e fases
-- ---------------------------------------------------------------------------

create table public.projetos (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nome text not null,
  area public.area,
  objetivo text,
  data_fim date,
  entrega_minima text,
  primeira_acao text,
  status text not null default 'fila' check (status in ('ativo', 'fila', 'concluido', 'arquivado')),
  aprendizado text,
  concluido_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  -- só nasce pelo ritual de largada: projeto ativo tem tudo preenchido
  check (status <> 'ativo' or (area is not null and objetivo is not null and data_fim is not null
         and entrega_minima is not null and primeira_acao is not null))
);

-- No máximo 3 projetos ativos por usuário.
create function public.limite_projetos_ativos() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'ativo' and (tg_op = 'INSERT' or old.status is distinct from 'ativo') then
    perform pg_advisory_xact_lock(hashtext(new.user_id::text));
    if (select count(*) from public.projetos
        where user_id = new.user_id and status = 'ativo' and id <> new.id) >= 3 then
      raise exception 'Você já tem 3 projetos ativos. Conclua ou arquive um para abrir a vaga.'
        using errcode = 'P0001', hint = 'limite_projetos';
    end if;
  end if;
  return new;
end $$;

create table public.fases (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  projeto_id uuid not null references public.projetos on delete cascade,
  ordem smallint not null check (ordem between 1 and 6),
  titulo text not null,
  concluida_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Missões
-- ---------------------------------------------------------------------------

create table public.missoes (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  titulo text not null,
  notas text,
  area public.area,
  status text not null default 'entrada' check (status in ('entrada', 'aberta', 'feita', 'arquivada')),
  data_planejada date,
  posicao_top3 smallint check (posicao_top3 between 1 and 3),
  projeto_id uuid references public.projetos on delete set null,
  fase_id uuid references public.fases on delete set null,
  origem text not null default 'manual' check (origem in ('manual', 'atalho', 'duet', 'recorrente')),
  feita_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (posicao_top3 is null or data_planejada is not null)
);

-- Uma única posição 1, 2 e 3 por dia.
create unique index missoes_top3_unico on public.missoes (user_id, data_planejada, posicao_top3)
  where posicao_top3 is not null;
create index missoes_data on public.missoes (user_id, data_planejada);

-- ---------------------------------------------------------------------------
-- Rotinas e combos
-- ---------------------------------------------------------------------------

create table public.combos (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nome text not null,
  periodo text not null check (periodo in ('manha', 'noite')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.rotinas (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nome text not null,
  area public.area not null,
  versao_completa text not null,
  versao_minima text not null,
  quantidade_completa numeric,
  quantidade_minima numeric,
  unidade text check (unidade in ('paginas', 'min', 'km', 'vezes')),
  conta_para_o_dia boolean not null default false,
  combo_id uuid references public.combos on delete set null,
  ordem_no_combo smallint,
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check ((unidade is null) = (quantidade_completa is null and quantidade_minima is null))
);

create table public.rotinas_registro (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  rotina_id uuid not null references public.rotinas on delete cascade,
  data date not null,
  versao text not null check (versao in ('completa', 'minima')),
  quantidade numeric,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, rotina_id, data)
);

-- ---------------------------------------------------------------------------
-- Foco, escrita, check-in e coringas
-- ---------------------------------------------------------------------------

create table public.blocos_foco (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  inicio timestamptz not null,
  termino_previsto timestamptz not null,
  duracao smallint not null check (duracao in (45, 90)),
  missao_id uuid references public.missoes on delete set null,
  projeto_id uuid references public.projetos on delete set null,
  rotina_id uuid references public.rotinas on delete set null,
  area public.area not null,
  concluido boolean not null default false,
  minutos_validos smallint check (minutos_validos between 0 and 90),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index blocos_foco_inicio on public.blocos_foco (user_id, inicio);

create table public.paginas (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  data date not null,
  texto text not null default '',
  palavras integer not null default 0 check (palavras >= 0),
  minutos_escrevendo integer not null default 0 check (minutos_escrevendo >= 0),
  area_xp public.area,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, data)
);

create table public.checkins (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  data date not null,
  humor smallint check (humor between 1 and 5),
  energia smallint check (energia between 1 and 5),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, data)
);

create table public.coringas (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  data_coberta date not null,
  usado_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, data_coberta)
);

-- ---------------------------------------------------------------------------
-- Loja, baú, cupons e conquistas
-- ---------------------------------------------------------------------------

create table public.loja_itens (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nome text not null,
  preco integer not null check (preco > 0),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.baus (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  rodada date not null check (extract(dow from rodada) = 0), -- o domingo que abre a rodada
  premio text not null check (premio in ('ouro20', 'ouro40', 'cupom')),
  aberto_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, rodada)
);

create table public.resgates (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  item_id uuid not null references public.loja_itens on delete restrict,
  preco_pago integer not null check (preco_pago >= 0),
  cupom_id uuid, -- ligado abaixo, depois de criar cupons
  resgatado_em timestamptz not null default now(),
  desfeito_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.cupons (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  bau_id uuid not null unique references public.baus on delete cascade,
  desconto smallint not null default 50 check (desconto = 50),
  valido_ate date not null,
  usado_em timestamptz,
  resgate_id uuid references public.resgates on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

alter table public.resgates
  add constraint resgates_cupom_fk foreign key (cupom_id) references public.cupons on delete set null;

create table public.conquistas (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  chave text not null,
  nome text not null,
  ganha_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, chave)
);

-- ---------------------------------------------------------------------------
-- Rituais e floresta
-- ---------------------------------------------------------------------------

create table public.rituais (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  tipo text not null check (tipo in ('abertura', 'fechamento', 'rodada', 'temporada')),
  chave text not null, -- a data (aaaa-mm-dd) ou a chave da semana/temporada
  concluido_em timestamptz,
  notas jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, tipo, chave)
);

create table public.plantios (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  temporada_id uuid not null references public.temporadas on delete cascade,
  rodada date not null check (extract(dow from rodada) = 0),
  especie text not null,
  variacao smallint not null check (variacao between 0 and 999),
  escolhida_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, rodada)
);

-- ---------------------------------------------------------------------------
-- Captura e preferências
-- ---------------------------------------------------------------------------

-- Só o hash do token. O token em si aparece uma vez, no aparelho.
create table public.tokens_captura (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  hash text not null unique check (hash ~ '^[0-9a-f]{64}$'), -- SHA-256 em hexadecimal
  revogado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Uma linha por usuário: o id é o próprio user_id.
create table public.preferencias (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  som boolean not null default true,
  tela_acesa_foco boolean not null default true,
  som_fim_foco boolean not null default true,
  duracao_foco smallint not null default 90 check (duracao_foco in (45, 90)),
  escrever_efeitos jsonb not null default '{"som": true, "sino": true, "batida": true, "cursor": true, "textura": true}',
  meta_palavras integer not null default 300 check (meta_palavras between 50 and 5000),
  tema text not null default 'brasa' check (tema in ('brasa', 'ametista', 'meianoite', 'grafite', 'petroleo')),
  reduzir_animacoes boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (id = user_id)
);

-- ---------------------------------------------------------------------------
-- Gatilhos, RLS e Realtime em todas as tabelas
-- ---------------------------------------------------------------------------

-- O nome começa depois de "projetos_lww" para rodar depois dele (ordem alfabética).
create trigger projetos_zlimite before insert or update on public.projetos
  for each row execute function public.limite_projetos_ativos();

do $$
declare t text;
begin
  foreach t in array array[
    'temporadas', 'marcos', 'projetos', 'fases', 'missoes', 'combos', 'rotinas',
    'rotinas_registro', 'blocos_foco', 'paginas', 'checkins', 'coringas', 'loja_itens',
    'baus', 'resgates', 'cupons', 'conquistas', 'rituais', 'plantios', 'tokens_captura',
    'preferencias'
  ] loop
    execute format('create trigger %I before update on public.%I
                    for each row execute function public.vence_mais_recente()', t || '_lww', t);
    execute format('alter table public.%I add column sincronizado_em timestamptz not null default now()', t);
    -- os nomes seguem a ordem alfabética em que o Postgres roda os gatilhos: _lww antes de _recebido
    execute format('create trigger %I before insert or update on public.%I
                    for each row execute function public.marcar_recebido()', t || '_recebido', t);
    execute format('create index %I on public.%I (user_id, sincronizado_em)', t || '_sync', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy so_o_dono on public.%I for all to authenticated
                    using (user_id = (select auth.uid()))
                    with check (user_id = (select auth.uid()))', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('revoke all on public.%I from anon', t);
    if t <> 'tokens_captura' then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Um token de captura revogado não volta a valer, e o hash não muda.
create function public.token_imutavel() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.hash <> old.hash then
    raise exception 'o hash do token não muda' using errcode = '42501';
  end if;
  if old.revogado_em is not null and new.revogado_em is null then
    raise exception 'token revogado não volta a valer' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger tokens_captura_imutavel before update on public.tokens_captura
  for each row execute function public.token_imutavel();
