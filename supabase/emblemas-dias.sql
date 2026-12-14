-- =====================================================================
-- EMBLEMAS "VIEWER DE CARTEIRINHA" (14/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql, baus-por-horas.sql,
-- emblemas-equipados.sql e emblemas-equipar-sozinho.sql.
--
-- 8 níveis, contando em quantos DIAS diferentes a pessoa viu a live (dia de Brasília):
--   I 3 · II 7 · III 15 · IV 30 · V 50 · VI 100 · VII 250 · VIII 500 dias
-- Um dia conta quando a pessoa assistiu pelo menos 10 minutos de live naquele dia
-- (para mudar, troque o 10 em "minimo_minutos" abaixo e rode de novo).
-- Conta todo o histórico (quem já tem os dias recebe agora) e, daqui pra frente, entrega na hora
-- em que o dia que fecha o número é contado.
-- Os emblemas ficam para SEMPRE: quem chega no nível II continua com o I, e assim por diante.
-- O BNH (admin) fica fora da contagem (a conta admin já recebe todos os emblemas sozinha).
-- =====================================================================

-- 1) Os 8 emblemas
insert into public.emblemas (id, nome, descricao, numero, ordem) values
  ('dias-1', 'Viewer de carteirinha I',    'Já vi a live do BNH durante 3 dias...',   'I',    64),
  ('dias-2', 'Viewer de carteirinha II',   'Já vi a live do BNH durante 7 dias...',   'II',   65),
  ('dias-3', 'Viewer de carteirinha III',  'Já vi a live do BNH durante 15 dias...',  'III',  66),
  ('dias-4', 'Viewer de carteirinha IV',   'Já vi a live do BNH durante 30 dias...',  'IV',   67),
  ('dias-5', 'Viewer de carteirinha V',    'Já vi a live do BNH durante 50 dias...',  'V',    68),
  ('dias-6', 'Viewer de carteirinha VI',   'Já vi a live do BNH durante 100 dias...', 'VI',   69),
  ('dias-7', 'Viewer de carteirinha VII',  'Já vi a live do BNH durante 250 dias...', 'VII',  70),
  ('dias-8', 'Viewer de carteirinha VIII', 'Já vi a live do BNH durante 500 dias...', 'VIII', 71)
on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao,
                               numero = excluded.numero, ordem = excluded.ordem;

-- 2) Mínimo de minutos para o dia contar
create or replace function public.emblema_dias_minimo_minutos()
returns integer language sql immutable set search_path = '' as $$ select 10 $$;

-- 3) Confere quantos dias UMA pessoa viu a live e dá os níveis que faltam
create or replace function public.atualizar_emblema_dias(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  n bigint;
begin
  if p_id is null or exists (select 1 from public.admins a where a.perfil_id = p_id) then return; end if;
  select count(*) into n from public.assistido_dia d
   where d.perfil_id = p_id and d.minutos >= public.emblema_dias_minimo_minutos();
  if n < 3 then return; end if;
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  select p_id, 'dias-' || l.nivel, 'Viu a live em ' || l.dias || ' dias'
    from (values (1, 3), (2, 7), (3, 15), (4, 30), (5, 50), (6, 100), (7, 250), (8, 500)) as l(nivel, dias)
   where l.dias <= n
   order by l.nivel
  on conflict (perfil_id, emblema) do nothing;
end;
$$;
revoke execute on function public.atualizar_emblema_dias(uuid) from public, anon, authenticated;

-- 4) Toda vez que os minutos de um dia sobem, confere o emblema da pessoa
create or replace function public.gatilho_emblema_dias()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- só quando o dia acabou de passar do mínimo (o dia passa a contar)
  if new.minutos >= public.emblema_dias_minimo_minutos()
     and (tg_op = 'INSERT' or coalesce(old.minutos, 0) < public.emblema_dias_minimo_minutos()) then
    perform public.atualizar_emblema_dias(new.perfil_id);
  end if;
  return null;
end;
$$;
revoke execute on function public.gatilho_emblema_dias() from public, anon, authenticated;
drop trigger if exists conferir_emblema_dias on public.assistido_dia;
create trigger conferir_emblema_dias after insert or update of minutos on public.assistido_dia
  for each row execute function public.gatilho_emblema_dias();

-- 5) Entrega agora para quem já tem os dias
select public.atualizar_emblema_dias(d.perfil_id)
  from (select distinct perfil_id from public.assistido_dia) d;

notify pgrst, 'reload schema';

-- Conferência: quantas pessoas estão em cada nível (a conta admin aparece em todos)
select e.numero as nivel, e.descricao, count(pe.perfil_id) as pessoas
  from public.emblemas e left join public.perfil_emblemas pe on pe.emblema = e.id
 where e.id like 'dias-%' group by e.numero, e.descricao, e.ordem order by e.ordem;
