-- Janela 1: o cofre e o agendamento da função `avisos`.
-- Os segredos nascem aqui dentro (no Vault) e nunca aparecem no repositório,
-- no app, no chat ou em log. Aplicada depois que a função `avisos` estiver no ar.
-- No Postgres dos testes (sem pg_cron e sem Vault) o bloco não faz nada.

do $migracao$
begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron')
     or not exists (select 1 from pg_namespace where nspname = 'vault') then
    raise notice 'sem pg_cron ou Vault: agendamento ignorado';
    return;
  end if;

  create extension if not exists pg_cron;
  create extension if not exists pg_net with schema extensions;

  -- Ler e guardar segredos do Cerne. Só o servidor (service_role) chama; só nomes "cerne_".
  execute $f$
    create function public.cerne_segredo(nome text) returns text
    language plpgsql security definer set search_path = '' as $$
    begin
      if nome !~ '^cerne_[a-z_]+$' then
        raise exception 'nome de segredo inválido' using errcode = '42501';
      end if;
      return (select decrypted_secret from vault.decrypted_secrets where name = nome);
    end $$
  $f$;
  execute $f$
    create function public.cerne_guardar_segredo(nome text, valor text) returns void
    language plpgsql security definer set search_path = '' as $$
    declare existente uuid;
    begin
      if nome !~ '^cerne_[a-z_]+$' then
        raise exception 'nome de segredo inválido' using errcode = '42501';
      end if;
      select id into existente from vault.secrets where name = nome;
      if existente is null then
        perform vault.create_secret(valor, nome);
      else
        perform vault.update_secret(existente, valor);
      end if;
    end $$
  $f$;
  revoke all on function public.cerne_segredo(text) from public, anon, authenticated;
  revoke all on function public.cerne_guardar_segredo(text, text) from public, anon, authenticated;
  grant execute on function public.cerne_segredo(text) to service_role;
  grant execute on function public.cerne_guardar_segredo(text, text) to service_role;

  -- O segredo do agendamento: 32 bytes aleatórios, gerados aqui mesmo.
  if not exists (select 1 from vault.secrets where name = 'cerne_cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'),
      'cerne_cron_secret', 'Cabeçalho x-cron-secret da função avisos');
  end if;

  -- A cada minuto. O segredo é lido do Vault na hora de cada chamada.
  perform cron.schedule('cerne-avisos', '* * * * *', $job$
    select net.http_post(
      url := 'https://zexjafzvpgclbeqsjtjm.supabase.co/functions/v1/avisos',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cerne_cron_secret')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 20000
    );
  $job$);
end $migracao$;

-- Para desfazer (não roda):
-- select cron.unschedule('cerne-avisos');
-- delete from vault.secrets where name like 'cerne\_%';
-- drop function public.cerne_segredo(text);
-- drop function public.cerne_guardar_segredo(text, text);
