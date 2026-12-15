-- =====================================================================
-- EMBLEMAS "AFF, FUI SCAMMADO" (15/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql e os SQL dos baús.
--
-- 10 níveis, contando os baús que a pessoa abriu no site (todos os tipos: Diário, Semanal,
-- Mensal, Baús da Loja, Baús de Raridade, Baú do Divulgador, baús do Inventário...):
--   I 10 · II 25 · III 50 · IV 100 · V 250 · VI 500 · VII 1.000 · VIII 2.500 · IX 5.000 · X 10.000
-- Cada baú aberto = 1 (é uma linha no histórico bau_aberturas).
-- Conta os baús já abertos desde o começo (quem já abriu recebe agora) e, daqui pra frente,
-- entrega na hora em que a pessoa abre o baú que fecha o número.
-- Os emblemas ficam para SEMPRE: quem chega no nível II continua com o I, e assim por diante.
-- O BNH (admin) fica fora da contagem (a conta admin já recebe todos os emblemas sozinha).
-- =====================================================================

-- 1) Os 10 emblemas
insert into public.emblemas (id, nome, descricao, numero, ordem) values
  ('baus-1',  'Aff, fui scammado I',    'Abri 10 baús no site.',     'I',    92),
  ('baus-2',  'Aff, fui scammado II',   'Abri 25 baús no site.',     'II',   93),
  ('baus-3',  'Aff, fui scammado III',  'Abri 50 baús no site.',     'III',  94),
  ('baus-4',  'Aff, fui scammado IV',   'Abri 100 baús no site.',    'IV',   95),
  ('baus-5',  'Aff, fui scammado V',    'Abri 250 baús no site.',    'V',    96),
  ('baus-6',  'Aff, fui scammado VI',   'Abri 500 baús no site.',    'VI',   97),
  ('baus-7',  'Aff, fui scammado VII',  'Abri 1.000 baús no site.',  'VII',  98),
  ('baus-8',  'Aff, fui scammado VIII', 'Abri 2.500 baús no site.',  'VIII', 99),
  ('baus-9',  'Aff, fui scammado IX',   'Abri 5.000 baús no site.',  'IX',   100),
  ('baus-10', 'Aff, fui scammado X',    'Abri 10.000 baús no site.', 'X',    101)
on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao,
                               numero = excluded.numero, ordem = excluded.ordem;

-- 2) Confere quantos baús UMA pessoa abriu e dá os níveis que faltam
create or replace function public.atualizar_emblema_baus(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  n bigint;
begin
  if p_id is null or exists (select 1 from public.admins a where a.perfil_id = p_id) then return; end if;
  select count(*) into n from public.bau_aberturas b where b.perfil_id = p_id;
  if n < 10 then return; end if;
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  select p_id, 'baus-' || l.nivel, 'Abriu ' || l.baus || ' baús no site'
    from (values (1, 10), (2, 25), (3, 50), (4, 100), (5, 250),
                 (6, 500), (7, 1000), (8, 2500), (9, 5000), (10, 10000)) as l(nivel, baus)
   where l.baus <= n
   order by l.nivel
  on conflict (perfil_id, emblema) do nothing;
end;
$$;
revoke execute on function public.atualizar_emblema_baus(uuid) from public, anon, authenticated;

-- 3) Toda vez que um baú é aberto, confere o emblema de quem abriu
create or replace function public.gatilho_emblema_baus()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.atualizar_emblema_baus(new.perfil_id);
  return null;
end;
$$;
revoke execute on function public.gatilho_emblema_baus() from public, anon, authenticated;
drop trigger if exists conferir_emblema_baus on public.bau_aberturas;
create trigger conferir_emblema_baus after insert on public.bau_aberturas
  for each row execute function public.gatilho_emblema_baus();

-- 4) Entrega agora para quem já abriu baús
select public.atualizar_emblema_baus(d.perfil_id)
  from (select distinct perfil_id from public.bau_aberturas) d;

notify pgrst, 'reload schema';

-- Conferência: quantas pessoas estão em cada nível (a conta admin aparece em todos)
select e.numero as nivel, e.descricao, count(pe.perfil_id) as pessoas
  from public.emblemas e left join public.perfil_emblemas pe on pe.emblema = e.id
 where e.id like 'baus-%' group by e.numero, e.descricao, e.ordem order by e.ordem;
