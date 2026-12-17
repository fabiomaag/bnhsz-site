-- =====================================================================
-- EMBLEMAS "CADEIRA" E "FAST HANDS GOD" (17/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql, fast-hands.sql,
-- emblemas-equipados.sql e emblemas-equipar-sozinho.sql.
--
-- CADEIRA: quem mandar !cadeira no chat da Twitch do BNH (a partir da publicação) ganha, uma vez só.
--   O servidor do site (o mesmo que lê o chat para os drops) avisa o banco. Fica guardado pela conta da
--   Twitch: quem manda antes de ter conta no site recebe quando vincular a Twitch.
--   O BNH (admin) já recebe todo emblema novo sozinho.
-- FAST HANDS GOD: quem chega no top 1 do Fast Hands ganha e nunca perde (mesmo saindo do top 1).
--   Top 1 = mesma regra do ranking "Melhores recordes": maior recorde; empate = quem chegou antes.
--   Quem é o top 1 agora recebe quando este arquivo rodar. Como os outros emblemas do Fast Hands
--   (id começando com "fh-"), a conta admin só ganha se chegar no top 1 jogando.
-- =====================================================================

-- 1) Os 2 emblemas
insert into public.emblemas (id, nome, descricao, numero, ordem) values
  ('cadeira', 'Cadeira',        'O bnh deixou a cadeira streamando mais uma vez?', '', 106),
  ('fh-god',  'Fast Hands God', 'Você chegou no top 1 do Fast Hands.',              '', 107)
on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao,
                               numero = excluded.numero, ordem = excluded.ordem;

-- 2) CADEIRA: lista de quem mandou !cadeira (por conta da Twitch; só o servidor mexe)
create table if not exists public.chat_cadeira (
  twitch_id    text primary key,
  login        text,
  mandou_em    timestamptz not null default now()
);
alter table public.chat_cadeira enable row level security;
revoke all on public.chat_cadeira from anon, authenticated;

-- O servidor chama quando alguém manda !cadeira
create or replace function public.registrar_cadeira(p_twitch_id text, p_login text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  pid uuid;
begin
  if coalesce(p_twitch_id, '') = '' then return false; end if;
  insert into public.chat_cadeira (twitch_id, login) values (p_twitch_id, nullif(lower(p_login), ''))
  on conflict (twitch_id) do nothing;
  select p.id into pid from public.perfis p where p.twitch_id = p_twitch_id;
  if pid is not null then
    insert into public.perfil_emblemas (perfil_id, emblema, motivo)
    values (pid, 'cadeira', 'Mandou !cadeira no chat')
    on conflict (perfil_id, emblema) do nothing;
  end if;
  return true;
end;
$$;
revoke execute on function public.registrar_cadeira(text, text) from public, anon, authenticated;
grant execute on function public.registrar_cadeira(text, text) to service_role;

-- Quem vincula a Twitch depois (ou cria a conta depois) recebe se já tinha mandado !cadeira
create or replace function public.gatilho_emblema_cadeira_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.twitch_id is not null and exists (select 1 from public.chat_cadeira c where c.twitch_id = new.twitch_id) then
    insert into public.perfil_emblemas (perfil_id, emblema, motivo)
    values (new.id, 'cadeira', 'Mandou !cadeira no chat')
    on conflict (perfil_id, emblema) do nothing;
  end if;
  return null;
end;
$$;
revoke execute on function public.gatilho_emblema_cadeira_perfil() from public, anon, authenticated;
drop trigger if exists conferir_emblema_cadeira on public.perfis;
create trigger conferir_emblema_cadeira after insert or update of twitch_id on public.perfis
  for each row execute function public.gatilho_emblema_cadeira_perfil();

-- 3) FAST HANDS GOD: dá o emblema a quem estiver no top 1 agora
create or replace function public.entregar_fh_god()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  topo uuid;
begin
  select f.perfil_id into topo
    from public.fh_partidas f
   where f.pontos > 0
   order by f.pontos desc, f.terminada_em asc nulls last
   limit 1;
  if topo is null then return; end if;
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  values (topo, 'fh-god', 'Chegou no top 1 do Fast Hands')
  on conflict (perfil_id, emblema) do nothing;
end;
$$;
revoke execute on function public.entregar_fh_god() from public, anon, authenticated;

-- Toda vez que uma partida termina, confere quem é o top 1
create or replace function public.gatilho_fh_god()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.entregar_fh_god();
  return null;
end;
$$;
revoke execute on function public.gatilho_fh_god() from public, anon, authenticated;
drop trigger if exists conferir_fh_god on public.fh_partidas;
create trigger conferir_fh_god after update of pontos on public.fh_partidas
  for each statement execute function public.gatilho_fh_god();

-- Entrega agora para o top 1 atual
select public.entregar_fh_god();

notify pgrst, 'reload schema';

-- Conferência: quem tem cada emblema (a conta admin aparece no Cadeira)
select e.nome as emblema, coalesce(nullif(p.nome, ''), p.twitch_login) as pessoa, pe.recebido_em
  from public.emblemas e
  left join public.perfil_emblemas pe on pe.emblema = e.id
  left join public.perfis p on p.id = pe.perfil_id
 where e.id in ('cadeira', 'fh-god') order by e.ordem, pe.recebido_em;
