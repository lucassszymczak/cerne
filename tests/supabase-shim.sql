-- Imitação mínima do que o Supabase já traz pronto, só para testar as
-- migrações num Postgres local (PGlite). Não vai para o projeto real.
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
create role anon nologin;
create role authenticated nologin;
grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
create publication supabase_realtime;
create role service_role nologin bypassrls;
