-- =====================================================================
-- EMBLEMAS "CONVIDEI A RAPAZIADA" (14/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql, divulgacao.sql,
-- emblemas-equipados.sql e emblemas-equipar-sozinho.sql.
--
-- 10 níveis (jacaré com faixa I a X), contando os amigos que a pessoa chamou pelo link de divulgação
-- e que VINCULARAM a Twitch no site (o mesmo número do ranking "Vincularam a Twitch"):
--   I 1 · II 3 · III 5 · IV 10 · V 15 · VI 20 · VII 30 · VIII 50 · IX 100 · X 250 amigos
-- Os emblemas ficam para SEMPRE: quem chega no nível II continua com o I, e assim por diante.
-- Cada nível novo entra com a data em que a pessoa chegou nele.
-- Não tem nada a ver com os emblemas Divulgador Bronze/Prata/Ouro das metas 25/50/100.
-- Quem já chamou amigos recebe agora. O BNH (admin) fica fora da contagem
-- (se o emblemas-admin.sql já foi rodado, a conta admin recebe os 10 níveis sozinha).
-- =====================================================================

-- 1) Os 10 emblemas
insert into public.emblemas (id, nome, descricao, numero, ordem) values
  ('convite-1',  'Convidei a rapaziada I',    'Chamei 1 amigo pra participar da comunidade do BNH!',    'I',    41),
  ('convite-2',  'Convidei a rapaziada II',   'Chamei 3 amigos pra participar da comunidade do BNH!',   'II',   42),
  ('convite-3',  'Convidei a rapaziada III',  'Chamei 5 amigos pra participar da comunidade do BNH!',   'III',  43),
  ('convite-4',  'Convidei a rapaziada IV',   'Chamei 10 amigos pra participar da comunidade do BNH!',  'IV',   44),
  ('convite-5',  'Convidei a rapaziada V',    'Chamei 15 amigos pra participar da comunidade do BNH!',  'V',    45),
  ('convite-6',  'Convidei a rapaziada VI',   'Chamei 20 amigos pra participar da comunidade do BNH!',  'VI',   46),
  ('convite-7',  'Convidei a rapaziada VII',  'Chamei 30 amigos pra participar da comunidade do BNH!',  'VII',  47),
  ('convite-8',  'Convidei a rapaziada VIII', 'Chamei 50 amigos pra participar da comunidade do BNH!',  'VIII', 48),
  ('convite-9',  'Convidei a rapaziada IX',   'Chamei 100 amigos pra participar da comunidade do BNH!', 'IX',   49),
  ('convite-10', 'Convidei a rapaziada X',    'Chamei 250 amigos pra participar da comunidade do BNH!', 'X',    50)
on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao,
                               numero = excluded.numero, ordem = excluded.ordem;

-- 2) Confere quantos amigos UMA pessoa chamou e dá os níveis que faltam
create or replace function public.atualizar_emblema_convite(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  n bigint;
begin
  if p_id is null or exists (select 1 from public.admins a where a.perfil_id = p_id) then return; end if;
  select count(*) into n from public.indicacoes where divulgador = p_id;
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  select p_id, 'convite-' || l.nivel, 'Chamou ' || l.amigos || case when l.amigos = 1 then ' amigo' else ' amigos' end
    from (values (1, 1), (2, 3), (3, 5), (4, 10), (5, 15), (6, 20), (7, 30), (8, 50), (9, 100), (10, 250)) as l(nivel, amigos)
   where l.amigos <= n
   order by l.nivel
  on conflict (perfil_id, emblema) do nothing;
end;
$$;
revoke execute on function public.atualizar_emblema_convite(uuid) from public, anon, authenticated;

-- 3) Toda vez que alguém vincula a Twitch pelo link de alguém, confere o emblema de quem chamou
create or replace function public.gatilho_emblema_convite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.atualizar_emblema_convite(new.divulgador);
  return null;
end;
$$;
revoke execute on function public.gatilho_emblema_convite() from public, anon, authenticated;
drop trigger if exists conferir_emblema_convite on public.indicacoes;
create trigger conferir_emblema_convite after insert on public.indicacoes
  for each row execute function public.gatilho_emblema_convite();

-- 4) Entrega agora para quem já chamou amigos
select public.atualizar_emblema_convite(d.divulgador) from (select distinct divulgador from public.indicacoes) d;

notify pgrst, 'reload schema';

-- Conferência: quantas pessoas estão em cada nível (a conta admin aparece em todos, se tiver rodado o emblemas-admin.sql)
select e.numero as nivel, e.descricao, count(pe.perfil_id) as pessoas
  from public.emblemas e left join public.perfil_emblemas pe on pe.emblema = e.id
 where e.id like 'convite-%' group by e.numero, e.descricao, e.ordem order by e.ordem;
