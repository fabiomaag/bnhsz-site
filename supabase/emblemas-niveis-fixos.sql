-- =====================================================================
-- EMBLEMAS DE HORAS E LEVEL FICAM PARA SEMPRE (14/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas-horas.sql, emblemas-level.sql
-- e emblemas-admin.sql (rode o emblemas-admin.sql primeiro).
--
-- Antes: Horas de live I..X e Level I..X "evoluíam" (ao ganhar o II, o I sumia).
-- Agora: cada nível fica na conta para sempre. Ao chegar no II, a pessoa ganha o II e continua com o I.
--  * Quem já tinha subido de nível recebe de volta, agora, os níveis anteriores que tinham sumido
--    (com a data de hoje).
--  * Emblema equipado: quem equipou "Horas" ou "Level" antes continua vendo o nível mais alto nesse lugar.
--    A pessoa pode trocar na Minha conta por qualquer nível que tenha.
-- =====================================================================

create or replace function public.atualizar_emblema_horas(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  horas numeric;
  nivel integer;
  limites integer[] := array[10, 30, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
begin
  if p_id is null or exists (select 1 from public.admins a where a.perfil_id = p_id) then return; end if;
  select coalesce(sum(minutos), 0) / 60.0 into horas from public.assistido where perfil_id = p_id;
  select count(*) into nivel from unnest(limites) l where horas >= l;
  if nivel = 0 then return; end if;
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  select p_id, 'horas-' || n, 'Chegou a ' || limites[n] || 'h de live'
    from generate_series(1, nivel) n
   where exists (select 1 from public.emblemas e where e.id = 'horas-' || n)
   order by n
  on conflict (perfil_id, emblema) do nothing;
end;
$$;
revoke execute on function public.atualizar_emblema_horas(uuid) from public, anon, authenticated;

create or replace function public.atualizar_emblema_level(p_id uuid, p_exp bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  lv integer;
  nivel integer;
  limites integer[] := array[20, 50, 100, 200, 300, 500, 750, 1000, 1500, 2000];
begin
  if p_id is null or exists (select 1 from public.admins a where a.perfil_id = p_id) then return; end if;
  lv := public.level_da_exp(coalesce(p_exp, 0));
  select count(*) into nivel from unnest(limites) l where lv >= l;
  if nivel = 0 then return; end if;
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  select p_id, 'level-' || n, 'Chegou ao level ' || limites[n]
    from generate_series(1, nivel) n
   where exists (select 1 from public.emblemas e where e.id = 'level-' || n)
   order by n
  on conflict (perfil_id, emblema) do nothing;
end;
$$;
revoke execute on function public.atualizar_emblema_level(uuid, bigint) from public, anon, authenticated;

-- Devolve agora os níveis anteriores para quem já tinha subido
select public.atualizar_emblema_horas(x.perfil_id) from (select distinct perfil_id from public.assistido) x;
select public.atualizar_emblema_level(p.id, p.exp) from public.perfis p where p.exp > 0;

notify pgrst, 'reload schema';

-- Conferência: quantas pessoas têm cada nível (agora quem tem o III também tem o I e o II)
select e.id, e.nome, count(pe.perfil_id) as pessoas
  from public.emblemas e left join public.perfil_emblemas pe on pe.emblema = e.id
 where e.id like 'horas-%' or e.id like 'level-%' group by e.id, e.nome, e.ordem order by e.ordem;
