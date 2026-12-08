-- =====================================================================
-- EMBLEMAS DE LEVEL (08/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql e hunts.sql.
--
-- 10 níveis (seta pra cima de bronze, prata, ouro, platina e diamante; faixa preta com I a X):
--   I lv 20 · II lv 50 · III lv 100 · IV lv 200 · V lv 300 · VI lv 500 · VII lv 750 · VIII lv 1.000 · IX lv 1.500 · X lv 2.000
-- É uma evolução: cada pessoa tem só UM emblema de level, o do nível mais alto que alcançou.
-- Quando ela passa de nível, o emblema anterior some e o novo aparece (com a data em que subiu).
-- Confere sozinho toda vez que a EXP da pessoa muda. O BNH (admin) fica fora, igual aos Rankings.
-- =====================================================================

insert into public.emblemas (id, nome, descricao, numero, ordem) values
  ('level-1',  'Level I',    'Cheguei ao level 20 da conta.',    'I',    21),
  ('level-2',  'Level II',   'Cheguei ao level 50 da conta.',    'II',   22),
  ('level-3',  'Level III',  'Cheguei ao level 100 da conta.',   'III',  23),
  ('level-4',  'Level IV',   'Cheguei ao level 200 da conta.',   'IV',   24),
  ('level-5',  'Level V',    'Cheguei ao level 300 da conta.',   'V',    25),
  ('level-6',  'Level VI',   'Cheguei ao level 500 da conta.',   'VI',   26),
  ('level-7',  'Level VII',  'Cheguei ao level 750 da conta.',   'VII',  27),
  ('level-8',  'Level VIII', 'Cheguei ao level 1.000 da conta.', 'VIII', 28),
  ('level-9',  'Level IX',   'Cheguei ao level 1.500 da conta.', 'IX',   29),
  ('level-10', 'Level X',    'Cheguei ao level 2.000 da conta.', 'X',    30)
on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao,
                               numero = excluded.numero, ordem = excluded.ordem;

-- Confere o level de UMA pessoa e troca o emblema se ela subiu
create or replace function public.atualizar_emblema_level(p_id uuid, p_exp bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  lv integer;
  nivel integer;
  atual text;
begin
  if p_id is null or exists (select 1 from public.admins a where a.perfil_id = p_id) then return; end if;
  lv := public.level_da_exp(coalesce(p_exp, 0));
  nivel := case when lv >= 2000 then 10 when lv >= 1500 then 9 when lv >= 1000 then 8
                when lv >= 750 then 7 when lv >= 500 then 6 when lv >= 300 then 5
                when lv >= 200 then 4 when lv >= 100 then 3 when lv >= 50 then 2
                when lv >= 20 then 1 else 0 end;
  if nivel = 0 then return; end if;
  select emblema into atual from public.perfil_emblemas
   where perfil_id = p_id and emblema like 'level-%'
   order by (substring(emblema from 7))::int desc limit 1;
  if atual is not null and (substring(atual from 7))::int >= nivel then return; end if;  -- nunca desce de nível
  delete from public.perfil_emblemas where perfil_id = p_id and emblema like 'level-%';
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  values (p_id, 'level-' || nivel, 'Chegou ao level ' || lv);
end;
$$;
revoke execute on function public.atualizar_emblema_level(uuid, bigint) from public, anon, authenticated;

create or replace function public.gatilho_emblema_level()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.exp is distinct from old.exp and coalesce(new.exp, 0) > coalesce(old.exp, 0) then
    perform public.atualizar_emblema_level(new.id, new.exp);
  end if;
  return null;
end;
$$;
revoke execute on function public.gatilho_emblema_level() from public, anon, authenticated;
drop trigger if exists conferir_emblema_level on public.perfis;
create trigger conferir_emblema_level after update of exp on public.perfis
  for each row execute function public.gatilho_emblema_level();

-- Entrega agora para quem já chegou ao level 20 ou mais
select public.atualizar_emblema_level(p.id, p.exp) from public.perfis p where p.exp > 0;

notify pgrst, 'reload schema';

-- Conferência: quantas pessoas estão em cada nível
select e.numero as nivel, e.descricao, count(pe.perfil_id) as pessoas
  from public.emblemas e left join public.perfil_emblemas pe on pe.emblema = e.id
 where e.id like 'level-%' group by e.numero, e.descricao, e.ordem order by e.ordem;
