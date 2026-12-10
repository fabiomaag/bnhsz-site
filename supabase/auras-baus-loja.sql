-- =====================================================================
-- AURAS DOS BAÚS DA LOJA + BOOSTS NOS BAÚS DA LOJA (10/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema: não duplica nada e não mexe em saldo, inventário nem histórico de ninguém.
-- Precisa ter rodado antes: baus-loja.sql, inventario-outfits.sql, bonus-outfits.sql, auras.sql,
-- baus-premios-novos.sql e loja-boosts.sql.
--
-- O que muda:
--  * 8 auras novas (uma por Baú da Loja, nas cores do baú): Bosque (Madeira), Rocha (Pedra), Forjada (Bronze), Aço (Ferro),
--    Lunar (Prata), Solar (Ouro), Boreal (Platina) e Prismática (Diamante). (10/12: nomes trocados; rodar de novo atualiza.)
--    Cada uma sai no seu baú com 0,5% de chance (na roleta aparece dourada, a mais rara do baú).
--  * Bônus das auras (a cada 10 min de live, igual ao bônus dos outfits completos; vale enquanto a aura
--    estiver APLICADA na conta, mesmo sem estar usando ela):
--      Bosque: sem bônus · Rocha, Forjada, Aço: +1% Cash · Lunar: +0,5% EXP · Solar: +1% EXP
--      Boreal: +1% EXP e +1% Cash · Prismática: +2% EXP e +2% Cash
--  * Boosts nos Baús da Loja (1% de EXP + 1% de Cash em cada baú):
--      Madeira/Pedra: +50% por 1h · Bronze/Ferro: +50% por 3h · Prata/Ouro: +100% por 1h · Platina/Diamante: +100% por 3h
--  * As porcentagens novas (0,5% + 1% + 1% = 2,5%) saem do prêmio de MAIOR chance de cada baú (o Cash pequeno).
-- =====================================================================

-- 1) Auras com bônus (as que já existiam ficam com 0)
alter table public.auras add column if not exists cash_pct numeric(5,2) not null default 0;
alter table public.auras add column if not exists exp_pct numeric(5,2) not null default 0;

insert into public.auras (id, nome, ordem, cash_pct, exp_pct) values
  ('madeira',  'Aura do Bosque',      21, 0, 0),
  ('pedra',    'Aura da Rocha',        22, 1, 0),
  ('bronze',   'Aura Forjada',       23, 1, 0),
  ('ferro',    'Aura de Aço',        24, 1, 0),
  ('prata',    'Aura Lunar', 25, 0, 0.5),
  ('ouro',     'Aura Solar',         26, 0, 1),
  ('platina',  'Aura Boreal',      27, 1, 1),
  ('diamante', 'Aura Prismática',     28, 2, 2)
on conflict (id) do update set nome = excluded.nome, ordem = excluded.ordem, cash_pct = excluded.cash_pct, exp_pct = excluded.exp_pct;

-- 2) Baús da Loja agora também podem dar ITEM (aura e boost vão pro Inventário)
alter table public.bau_premios add column if not exists item text;
alter table public.bau_premios add column if not exists item_nome text;
alter table public.bau_premios drop constraint if exists bau_premios_tipo_check;
alter table public.bau_premios add constraint bau_premios_tipo_check check (tipo in ('gold_coins', 'points', 'rubini_coins', 'addon', 'item'));

-- 3) Prêmios novos de cada baú (chance em décimos de por cento: 5 = 0,5%, 10 = 1%)
delete from public.bau_premios where tipo = 'item' and (item like 'aura-%' or item like 'boost-%');
insert into public.bau_premios (bau_id, ordem, tipo, quantidade, outfit, addon, item, item_nome, chance)
select v.bau, p.ordem, 'item', 1, null, null, p.item, p.nome, p.chance
from (values
  ('madeira',  'Aura do Bosque',      '50', '1h', '+50%',  '1 hora'),
  ('pedra',    'Aura da Rocha',        '50', '1h', '+50%',  '1 hora'),
  ('bronze',   'Aura Forjada',       '50', '3h', '+50%',  '3 horas'),
  ('ferro',    'Aura de Aço',        '50', '3h', '+50%',  '3 horas'),
  ('prata',    'Aura Lunar', '100', '1h', '+100%', '1 hora'),
  ('ouro',     'Aura Solar',         '100', '1h', '+100%', '1 hora'),
  ('platina',  'Aura Boreal',      '100', '3h', '+100%', '3 horas'),
  ('diamante', 'Aura Prismática',     '100', '3h', '+100%', '3 horas')
) as v(bau, aura_nome, pct, h, pct_txt, h_txt)
join public.loja_baus b on b.id = v.bau
cross join lateral (values
  (20, 'aura-' || v.bau, v.aura_nome, 5),
  (21, 'boost-exp-'  || v.pct || '-' || v.h, 'Boost ' || v.pct_txt || ' EXP ('  || v.h_txt || ')', 10),
  (22, 'boost-cash-' || v.pct || '-' || v.h, 'Boost ' || v.pct_txt || ' Cash (' || v.h_txt || ')', 10)
) as p(ordem, item, nome, chance);

-- tira a diferença do prêmio de maior chance de cada baú, pra cada baú somar 100% de novo
update public.bau_premios bp
   set chance = bp.chance + (1000 - t.total)
  from (select bau_id, sum(chance) as total from public.bau_premios group by bau_id) t,
       (select distinct on (bau_id) bau_id, ordem from public.bau_premios
         where tipo <> 'item' order by bau_id, chance desc, ordem) m
 where bp.bau_id = t.bau_id and m.bau_id = bp.bau_id and bp.ordem = m.ordem and t.total <> 1000;

-- 4) Abrir baú da loja: agora também entrega item (aura ou boost vão pro Inventário)
create or replace function public.abrir_bau(p_bau text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  b public.loja_baus;
  pr public.bau_premios;
  q_bau integer;
  q_chave integer;
  sorteio integer;
  acumulado integer := 0;
  sexo_addon text;
  repetido boolean := false;
  tipo_final text;
  qtd_final bigint;
  item_novo text;
  tem_item integer;
  pf record;
  nome_outfit text;
  motivo text;
begin
  if eu is null then raise exception 'Entre com a Twitch primeiro'; end if;
  select * into b from public.loja_baus where id = p_bau;
  if b.id is null then raise exception 'Baú não encontrado'; end if;

  select quantidade into q_bau from public.inventario where perfil_id = eu and item = 'bau-' || b.id for update;
  select quantidade into q_chave from public.inventario where perfil_id = eu and item = 'chave-' || b.id for update;
  if coalesce(q_bau, 0) < 1 then raise exception 'Você não tem esse baú'; end if;
  if coalesce(q_chave, 0) < 1 then raise exception 'Você não tem a chave desse baú'; end if;
  update public.inventario set quantidade = quantidade - 1, atualizado_em = now()
    where perfil_id = eu and item in ('bau-' || b.id, 'chave-' || b.id);

  sorteio := 1 + floor(random() * 1000)::integer;
  for pr in select * from public.bau_premios where bau_id = b.id order by ordem loop
    acumulado := acumulado + pr.chance;
    exit when sorteio <= acumulado;
  end loop;

  tipo_final := pr.tipo;
  qtd_final := pr.quantidade;
  motivo := 'Abriu ' || b.nome;

  if pr.tipo = 'addon' then
    select o.nome into nome_outfit from public.outfits o where o.id = pr.outfit;
    sexo_addon := case when pr.addon = 2 and pr.outfit = 'summoner' then 'male' when pr.addon = 2 and pr.outfit = 'mage' then 'female' end;
    repetido := public.ja_tem_outfit(eu, 'addon', pr.outfit, pr.addon, sexo_addon);
    item_novo := public.item_outfit('addon', pr.outfit, pr.addon, sexo_addon);
    tem_item := public.dar_item(eu, item_novo, 1);
    qtd_final := 1;
  elsif pr.tipo = 'item' then
    tem_item := public.dar_item(eu, pr.item, greatest(1, pr.quantidade)::integer);
    qtd_final := greatest(1, pr.quantidade);
  end if;

  if tipo_final in ('gold_coins', 'points', 'rubini_coins') then
    if tipo_final = 'gold_coins' then update public.perfis set gold_coins = gold_coins + qtd_final where id = eu;
    elsif tipo_final = 'points' then update public.perfis set points = points + qtd_final where id = eu;
    else update public.perfis set rubini_coins = rubini_coins + qtd_final where id = eu; end if;
    insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (eu, tipo_final, qtd_final, motivo);
  end if;

  insert into public.bau_aberturas (perfil_id, bau_id, tipo, quantidade, outfit, addon, repetido)
    values (eu, b.id, case when pr.tipo = 'item' then pr.item else pr.tipo end,
            case when pr.tipo = 'addon' then 0 else qtd_final end, pr.outfit, pr.addon, false);

  select gold_coins, points, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object(
    'bau', b.id, 'tipo', pr.tipo, 'quantidade', qtd_final, 'moeda', tipo_final,
    'outfit', pr.outfit, 'outfit_nome', nome_outfit, 'addon', pr.addon, 'sexo', sexo_addon, 'repetido', repetido,
    'inventario', pr.tipo = 'addon', 'item_inv', item_novo, 'item_inv_tem', case when pr.tipo = 'addon' then tem_item end,
    'item', pr.item, 'item_nome', pr.item_nome, 'item_tem', case when pr.tipo = 'item' then tem_item end,
    'gold_coins', pf.gold_coins, 'points', pf.points, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.abrir_bau(text) from public, anon;
grant execute on function public.abrir_bau(text) to authenticated;

-- 5) Bônus: outfits completos (igual antes) + auras aplicadas na conta que têm bônus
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
      where case b.sexo
              when 'male'   then public.addons_do_sexo(po.addons, 'male') = 3
              when 'female' then public.addons_do_sexo(po.addons, 'female') = 3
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

-- Conferir depois de rodar (opcional):
--   select bau_id, sum(chance) from public.bau_premios group by 1 order by 1;                       -- todos 1000
--   select bau_id, ordem, tipo, item, chance from public.bau_premios where ordem in (1, 20, 21, 22) order by bau_id, ordem;
