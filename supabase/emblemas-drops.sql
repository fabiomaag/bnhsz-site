-- =====================================================================
-- EMBLEMAS "PROFISSIONAL NO !RESGATAR" (14/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql, drops-twitch.sql,
-- emblemas-equipados.sql e emblemas-equipar-sozinho.sql.
--
-- 3 níveis, contando os drops do chat da live que a pessoa resgatou (!resgatar):
--   I 10 · II 30 · III 100 drops
-- Conta os drops que já foram resgatados desde o começo (quem já pegou recebe agora) e, daqui pra
-- frente, entrega na hora em que a pessoa resgata o drop que fecha o número.
-- NÃO contam os presentes que o BNH deu à mão (criados sem live), só drops de verdade da live.
-- Os emblemas ficam para SEMPRE: quem chega no nível II continua com o I, e assim por diante.
-- O BNH (admin) fica fora da contagem (a conta admin já recebe todos os emblemas sozinha).
-- =====================================================================

-- 1) Os 3 emblemas
insert into public.emblemas (id, nome, descricao, numero, ordem) values
  ('drops-1', 'Profissional no !resgatar I',   'Eu resgatei primeiro que todo mundo 10 vezes.',  'I',   61),
  ('drops-2', 'Profissional no !resgatar II',  'Eu resgatei primeiro que todo mundo 30 vezes.',  'II',  62),
  ('drops-3', 'Profissional no !resgatar III', 'Eu resgatei primeiro que todo mundo 100 vezes.', 'III', 63)
on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao,
                               numero = excluded.numero, ordem = excluded.ordem;

-- 2) Confere quantos drops UMA pessoa resgatou e dá os níveis que faltam
create or replace function public.atualizar_emblema_drops(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  n bigint;
begin
  if p_id is null or exists (select 1 from public.admins a where a.perfil_id = p_id) then return; end if;
  select count(*) into n from public.drops_twitch d
   where d.perfil_id = p_id and d.resgatado_em is not null and d.live_id is not null;
  if n < 10 then return; end if;
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  select p_id, 'drops-' || l.nivel, 'Resgatou ' || l.drops || ' drops no chat'
    from (values (1, 10), (2, 30), (3, 100)) as l(nivel, drops)
   where l.drops <= n
   order by l.nivel
  on conflict (perfil_id, emblema) do nothing;
end;
$$;
revoke execute on function public.atualizar_emblema_drops(uuid) from public, anon, authenticated;

-- 3) Toda vez que um drop é resgatado, confere o emblema de quem resgatou
create or replace function public.gatilho_emblema_drops()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.resgatado_em is not null and new.live_id is not null then
    perform public.atualizar_emblema_drops(new.perfil_id);
  end if;
  return null;
end;
$$;
revoke execute on function public.gatilho_emblema_drops() from public, anon, authenticated;
drop trigger if exists conferir_emblema_drops on public.drops_twitch;
create trigger conferir_emblema_drops after insert or update of resgatado_em on public.drops_twitch
  for each row execute function public.gatilho_emblema_drops();

-- 4) Entrega agora para quem já resgatou drops
select public.atualizar_emblema_drops(d.perfil_id)
  from (select distinct perfil_id from public.drops_twitch where resgatado_em is not null and live_id is not null) d;

notify pgrst, 'reload schema';

-- Conferência: quantas pessoas estão em cada nível (a conta admin aparece em todos)
select e.numero as nivel, e.descricao, count(pe.perfil_id) as pessoas
  from public.emblemas e left join public.perfil_emblemas pe on pe.emblema = e.id
 where e.id like 'drops-%' group by e.numero, e.descricao, e.ordem order by e.ordem;
