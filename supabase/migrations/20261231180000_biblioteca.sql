-- Biblioteca: os livros do Lucas, a meta de leitura do ano e as páginas escritas que vão para o livro dele.
-- Tudo aditivo: nada que existe muda de significado, e as regras do jogo não mudam.
create table public.livros (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 200),
  autor text not null default '' check (char_length(autor) <= 200),
  paginas integer check (paginas between 1 and 20000), -- vazio: o Lucas ainda não informou
  pagina_atual integer not null default 0 check (pagina_atual between 0 and 20000),
  status text not null default 'quero' check (status in ('quero', 'lendo', 'lido')),
  modelo text not null check (modelo in ('vinho', 'marinho', 'conhaque', 'musgo', 'areia', 'preto',
    'terracota', 'petroleo', 'grafite', 'ocre', 'ameixa', 'marmore')), -- lombada e capa, escolhidas quando o livro entra
  comecado_em date,
  terminado_em date,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check ((status = 'lido') = (terminado_em is not null))
);

create table public.metas_leitura (
  id uuid primary key, -- idDe(userId, "meta-leitura", ano)
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ano smallint not null check (ano between 2026 and 2100),
  livros smallint not null check (livros between 1 and 365),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, ano)
);

alter table public.paginas add column no_livro boolean not null default false;
alter table public.preferencias add column livro_titulo text check (char_length(livro_titulo) <= 80);

-- As mesmas regras das outras tabelas: vence o mais recente, só o dono, Realtime.
do $$
declare t text;
begin
  foreach t in array array['livros', 'metas_leitura'] loop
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
