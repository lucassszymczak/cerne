-- Conectar aparelhos por código gerado no app (aprovado pelo Lucas em 31/12, testado pelo estúdio).
-- Código para conectar outro aparelho: um por usuário, vale 5 minutos e serve uma vez.
-- Guarda só o hash. O app não lê nem grava aqui: só a função `parear`, no servidor.
create table public.codigos_aparelho (
  user_id uuid primary key references auth.users on delete cascade,
  hash text not null check (hash ~ '^[0-9a-f]{64}$'),
  expira_em timestamptz not null,
  erros smallint not null default 0,
  gerados smallint not null default 1,
  desde timestamptz not null default now()
);
alter table public.codigos_aparelho enable row level security;
alter table public.codigos_aparelho force row level security;
revoke all on public.codigos_aparelho from public, anon, authenticated;
grant select, insert, update, delete on public.codigos_aparelho to service_role;

-- Guarda um código novo no lugar do anterior. Devolve false se passar de 10 por hora.
create function public.guardar_codigo_aparelho(p_user uuid, p_hash text) returns boolean
language sql set search_path = '' as $$
  with g as (
    insert into public.codigos_aparelho as c (user_id, hash, expira_em)
    values (p_user, p_hash, now() + interval '5 minutes')
    on conflict (user_id) do update set
      hash = excluded.hash, expira_em = excluded.expira_em, erros = 0,
      gerados = case when c.desde < now() - interval '1 hour' then 1 else c.gerados + 1 end,
      desde = case when c.desde < now() - interval '1 hour' then now() else c.desde end
    where c.desde < now() - interval '1 hour' or c.gerados < 10
    returning 1
  ) select exists (select 1 from g);
$$;

-- Usa o código: devolve o dono e apaga. Errou: conta em todos os que estão valendo; com 5 erros, o código morre.
create function public.usar_codigo_aparelho(p_hash text) returns uuid
language plpgsql set search_path = '' as $$
declare dono uuid;
begin
  delete from public.codigos_aparelho
   where hash = p_hash and expira_em > now() and erros < 5
  returning user_id into dono;
  if dono is null then
    update public.codigos_aparelho set erros = erros + 1 where expira_em > now() and erros < 5;
  end if;
  return dono;
end $$;

revoke all on function public.guardar_codigo_aparelho(uuid, text) from public, anon, authenticated;
revoke all on function public.usar_codigo_aparelho(text) from public, anon, authenticated;
grant execute on function public.guardar_codigo_aparelho(uuid, text) to service_role;
grant execute on function public.usar_codigo_aparelho(text) to service_role;
