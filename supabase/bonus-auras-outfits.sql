-- =====================================================================
-- BÔNUS NAS AURAS E OUTFITS QUE AINDA NÃO TINHAM (15/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema: não duplica nada e não mexe em saldo, inventário nem histórico de ninguém.
-- Precisa ter rodado antes: bonus-outfits.sql, auras.sql, baus-raridade-premios.sql e auras-baus-loja.sql.
--
-- O que muda (bônus a cada 10 min de live, igual aos outros):
--  * Auras (valem enquanto a aura estiver APLICADA na conta):
--      Bosque, Fogo, Energia, Gelo, Veneno, Prata e Esmeralda: +0,5% Cash
--      Safira: +1% Cash · Arcana: +1% Cash e +1% EXP
--      Celestial: +2% Cash e +2% EXP · Mítica: +3% Cash e +3% EXP
--  * Golden Outfit completo (Addon 1 + Addon 2): +5% Cash e +3% EXP
--  * Cada Retro Outfit (Knight, Citizen, Warrior, Summoner, Hunter, Mage, Nobleman): +0,1% Cash
--    (os Retros não têm addon: o bônus vale só de ter o outfit na conta)
--  * Monk e Summoner Female continuam sem bônus próprio (o Summoner Female vem junto com o
--    Mage Male no Ferumbras Hat, que já dá +10% Cash e +5% EXP).
-- =====================================================================

-- 1) Auras
update public.auras set cash_pct = 0.5, exp_pct = 0 where id in ('madeira', 'fogo', 'energia', 'gelo', 'veneno', 'comum', 'incomum');
update public.auras set cash_pct = 1,   exp_pct = 0 where id = 'raro';
update public.auras set cash_pct = 1,   exp_pct = 1 where id = 'epico';
update public.auras set cash_pct = 2,   exp_pct = 2 where id = 'lendario';
update public.auras set cash_pct = 3,   exp_pct = 3 where id = 'mitico';

-- 2) Outfits: bônus que vale só de ter o outfit (sem addon), para os Retros
alter table public.outfit_bonus add column if not exists so_outfit boolean not null default false;

insert into public.outfit_bonus (outfit, sexo, cash_pct, exp_pct, ordem, so_outfit) values
  ('golden',         null, 5,   3, 30, false),
  ('retro-knight',   null, 0.1, 0, 31, true),
  ('retro-citizen',  null, 0.1, 0, 32, true),
  ('retro-warrior',  null, 0.1, 0, 33, true),
  ('retro-summoner', null, 0.1, 0, 34, true),
  ('retro-hunter',   null, 0.1, 0, 35, true),
  ('retro-mage',     null, 0.1, 0, 36, true),
  ('retro-nobleman', null, 0.1, 0, 37, true)
on conflict (outfit, (coalesce(sexo, ''))) do update
  set cash_pct = excluded.cash_pct, exp_pct = excluded.exp_pct, ordem = excluded.ordem, so_outfit = excluded.so_outfit;

-- 3) Soma dos bônus: igual antes, mas os outfits "so_outfit" contam só de ter o outfit na conta
create or replace function public.bonus_outfits(p_perfil uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with o as (
    select b.outfit, o.nome, b.sexo, b.cash_pct, b.exp_pct, b.ordem
    from (
      select distinct on (b.outfit) b.*
      from public.outfit_bonus b
      join public.perfil_outfits po on po.outfit = b.outfit and po.perfil_id = p_perfil
      where case
              when b.so_outfit       then po.tem_outfit
              when b.sexo = 'male'   then public.addons_do_sexo(po.addons, 'male') = 3
              when b.sexo = 'female' then public.addons_do_sexo(po.addons, 'female') = 3
              else public.addons_do_sexo(po.addons, 'male') = 3 or public.addons_do_sexo(po.addons, 'female') = 3
            end
      order by b.outfit, b.cash_pct + b.exp_pct desc
    ) b
    join public.outfits o on o.id = b.outfit
  ), a as (
    select au.id, au.nome, au.cash_pct, au.exp_pct, au.ordem
    from public.perfil_auras pa
    join public.auras au on au.id = pa.aura
    where pa.perfil_id = p_perfil and (au.cash_pct > 0 or au.exp_pct > 0)
  )
  select jsonb_build_object(
    'cash', coalesce((select sum(cash_pct) from o), 0) + coalesce((select sum(cash_pct) from a), 0),
    'exp',  coalesce((select sum(exp_pct) from o), 0)  + coalesce((select sum(exp_pct) from a), 0),
    'lista', coalesce((select jsonb_agg(jsonb_build_object('outfit', outfit, 'nome', nome, 'sexo', sexo,
                                                          'cash', cash_pct, 'exp', exp_pct) order by ordem) from o), '[]'::jsonb)
          || coalesce((select jsonb_agg(jsonb_build_object('outfit', 'aura-' || id, 'aura', id, 'nome', nome,
                                                          'cash', cash_pct, 'exp', exp_pct) order by ordem) from a), '[]'::jsonb));
$$;
revoke execute on function public.bonus_outfits(uuid) from public, anon, authenticated;

-- CONFERÊNCIA: tem que aparecer a lista de auras com o bônus novo, o Golden (5 e 3) e os 7 Retros (0.10)
select 'aura' as tipo, nome, cash_pct as cash, exp_pct as exp from public.auras
union all
select 'outfit', o.nome, b.cash_pct, b.exp_pct from public.outfit_bonus b join public.outfits o on o.id = b.outfit
where b.outfit = 'golden' or b.outfit like 'retro-%'
order by 1, 2;
