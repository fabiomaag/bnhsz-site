-- ATENÇÃO (08/12/2026): os prêmios do Semanal/Mensal foram trocados em baus-premios-novos.sql. Se rodar este arquivo de novo, rode baus-premios-novos.sql depois.
-- =====================================================================
-- BAÚS DE RARIDADE + fim do Baú da Twitch (07/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: baus-por-horas.sql.
--
-- O que muda:
--  * Baú Mensal: ganha os prêmios do antigo Baú da Twitch (sem o Golden Outfit).
--  * Baú Semanal: os mesmos prêmios, com Rubini Coins e Cash 4x menores.
--  * Addons do Mage (só MALE) e do Summoner (só FEMALE), Addon 1 e Addon 2:
--      0,5% cada no Baú Mensal e 0,2% cada no Baú Semanal.
--    O item vai pro Inventário já com o sexo no nome (ex.: addon-1-mage-male) e, ao aplicar,
--    só libera naquele sexo. Não tem como sair do jeito errado.
--  * Recompensas diárias de dezembro: dia 28 = Baú Mítico, dia 31 = Chave do Baú Mítico.
--  * Quem já tinha Baú da Twitch ou Chave da Twitch guardado ganha o mesmo tanto em
--    Baú Mítico / Chave do Baú Mítico.
--  * O Baú da Twitch é apagado (tabela de prêmios e função de abrir).
--  * NADA de ninguém se perde: outfits/addons já ganhos (inclusive Golden Outfit), itens do
--    Inventário, saldos e histórico de baús abertos continuam iguais.
-- =====================================================================

-- 1) Baú Semanal e Mensal passam a aceitar addon (com o sexo)
alter table public.bau_periodo_premios add column if not exists addon integer;
alter table public.bau_periodo_premios add column if not exists sexo text;
alter table public.bau_periodo_premios drop constraint if exists bau_periodo_premios_tipo_check;
alter table public.bau_periodo_premios add constraint bau_periodo_premios_tipo_check
  check (tipo in ('gold_coins', 'points', 'rubini_coins', 'outfit', 'addon', 'item'));
alter table public.bau_periodo_premios drop constraint if exists bau_periodo_premios_addon_check;
alter table public.bau_periodo_premios add constraint bau_periodo_premios_addon_check
  check (tipo <> 'addon' or (addon in (1, 2) and outfit is not null and (
           (outfit = 'mage' and sexo = 'male') or (outfit = 'summoner' and sexo = 'female') or
           (outfit not in ('mage', 'summoner') and (sexo is null or sexo in ('male', 'female'))))));

-- 2) Prêmios novos. chance em DÉCIMOS de por cento (10 = 1%, 2 = 0,2%). Cada baú tem que somar 1000.
delete from public.bau_periodo_premios;
insert into public.bau_periodo_premios (bau, ordem, tipo, quantidade, outfit, addon, sexo, item, item_nome, chance) values
  -- BAÚ MENSAL (100h) = antigo Baú da Twitch, sem o Golden Outfit
  ('mensal',  1, 'rubini_coins',     200, null,       null, null,     null,             null,                    5),
  ('mensal',  2, 'rubini_coins',     100, null,       null, null,     null,             null,                   10),
  ('mensal',  3, 'rubini_coins',      50, null,       null, null,     null,             null,                   20),
  ('mensal',  4, 'rubini_coins',      25, null,       null, null,     null,             null,                  150),
  ('mensal',  5, 'rubini_coins',      20, null,       null, null,     null,             null,                  300),
  ('mensal',  6, 'gold_coins',   5000000, null,       null, null,     null,             null,                   25),
  ('mensal',  7, 'gold_coins',   2500000, null,       null, null,     null,             null,                   50),
  ('mensal',  8, 'gold_coins',   1000000, null,       null, null,     null,             null,                  100),
  ('mensal',  9, 'gold_coins',    700800, null,       null, null,     null,             null,                  160),
  ('mensal', 10, 'addon',              1, 'mage',        1, 'male',   null,             null,                    5),
  ('mensal', 11, 'addon',              1, 'mage',        2, 'male',   null,             null,                    5),
  ('mensal', 12, 'addon',              1, 'summoner',    1, 'female', null,             null,                    5),
  ('mensal', 13, 'addon',              1, 'summoner',    2, 'female', null,             null,                    5),
  ('mensal', 14, 'item',               1, null,       null, null,     'bau-lendario',   'Baú Lendário',         50),
  ('mensal', 15, 'item',               1, null,       null, null,     'bau-mitico',     'Baú Mítico',           30),
  ('mensal', 16, 'item',               1, null,       null, null,     'chave-lendario', 'Chave do Baú Lendário',50),
  ('mensal', 17, 'item',               1, null,       null, null,     'chave-mitico',   'Chave do Baú Mítico',  30),
  -- BAÚ SEMANAL (30h) = mesmos prêmios com Rubini Coins e Cash 4x menores; addons 0,2% cada
  --   (o 1,2% que sobrou dos addons foi pro prêmio mais comum, 5 Rubini Coins)
  ('semanal',  1, 'rubini_coins',     50, null,       null, null,     null,             null,                    5),
  ('semanal',  2, 'rubini_coins',     25, null,       null, null,     null,             null,                   10),
  ('semanal',  3, 'rubini_coins',     12, null,       null, null,     null,             null,                   20),
  ('semanal',  4, 'rubini_coins',      6, null,       null, null,     null,             null,                  150),
  ('semanal',  5, 'rubini_coins',      5, null,       null, null,     null,             null,                  312),
  ('semanal',  6, 'gold_coins',  1250000, null,       null, null,     null,             null,                   25),
  ('semanal',  7, 'gold_coins',   625000, null,       null, null,     null,             null,                   50),
  ('semanal',  8, 'gold_coins',   250000, null,       null, null,     null,             null,                  100),
  ('semanal',  9, 'gold_coins',   175200, null,       null, null,     null,             null,                  160),
  ('semanal', 10, 'addon',             1, 'mage',        1, 'male',   null,             null,                    2),
  ('semanal', 11, 'addon',             1, 'mage',        2, 'male',   null,             null,                    2),
  ('semanal', 12, 'addon',             1, 'summoner',    1, 'female', null,             null,                    2),
  ('semanal', 13, 'addon',             1, 'summoner',    2, 'female', null,             null,                    2),
  ('semanal', 14, 'item',              1, null,       null, null,     'bau-lendario',   'Baú Lendário',         50),
  ('semanal', 15, 'item',              1, null,       null, null,     'bau-mitico',     'Baú Mítico',           30),
  ('semanal', 16, 'item',              1, null,       null, null,     'chave-lendario', 'Chave do Baú Lendário',50),
  ('semanal', 17, 'item',              1, null,       null, null,     'chave-mitico',   'Chave do Baú Mítico',  30);

-- 3) Abrir o Baú Diário/Semanal/Mensal agora entende addon (com o sexo certo)
create or replace function public.abrir_bau_horas(p_bau text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  b public.bau_horas;
  per daterange;
  mins integer;
  pr record;
  sorteio integer;
  acumulado integer := 0;
  tipo_final text;
  qtd_final bigint;
  tem_item integer;
  item_novo text;
  tem_inv integer;
  repetido boolean := false;
  pf record;
  nome_outfit text;
  motivo text;
  achou boolean := false;
begin
  if eu is null then raise exception 'Entre com a Twitch primeiro'; end if;
  select * into b from public.bau_horas where id = p_bau;
  if b.id is null then raise exception 'Baú não encontrado'; end if;

  -- trava a conta enquanto confere (dois cliques ao mesmo tempo não abrem duas vezes)
  perform 1 from public.perfis where id = eu for update;
  if not found then raise exception 'Conta não encontrada'; end if;

  per := public.bau_horas_periodo(b.id, (now() at time zone 'America/Sao_Paulo')::date);
  if exists (select 1 from public.bau_horas_resgates where perfil_id = eu and bau = b.id and periodo = lower(per)) then
    raise exception 'Você já abriu esse baú neste período';
  end if;
  mins := public.minutos_no_periodo(eu, per);
  if mins < b.horas * 60 then
    raise exception 'Faltam horas de live: precisa de % horas e você tem % min', b.horas, mins;
  end if;

  insert into public.bau_horas_resgates (perfil_id, bau, periodo, minutos) values (eu, b.id, lower(per), mins);

  -- sorteio de 1 a 1000 feito aqui no servidor
  sorteio := 1 + floor(random() * 1000)::integer;
  for pr in
    select x.ordem, x.tipo, x.quantidade, x.outfit, x.addon, x.sexo, x.item, x.item_nome, x.chance from (
      select d.ordem, d.tipo, d.quantidade, d.outfit, null::integer as addon, null::text as sexo, d.item, d.item_nome, d.chance
        from public.bau_diario_premios d where b.id = 'diario'
      union all
      select p.ordem, p.tipo, p.quantidade, p.outfit, p.addon, p.sexo, p.item, p.item_nome, p.chance
        from public.bau_periodo_premios p where p.bau = b.id
    ) x order by x.ordem
  loop
    achou := true;
    acumulado := acumulado + pr.chance;
    exit when sorteio <= acumulado;
  end loop;
  if not achou then raise exception 'Os prêmios desse baú ainda não foram cadastrados'; end if;

  tipo_final := pr.tipo;
  qtd_final := pr.quantidade;
  motivo := 'Abriu o ' || b.nome;

  if pr.tipo = 'outfit' then
    select o.nome into nome_outfit from public.outfits o where o.id = pr.outfit;
    repetido := public.ja_tem_outfit(eu, 'outfit', pr.outfit, null, null);
    item_novo := public.item_outfit('outfit', pr.outfit, null, null);
    tem_inv := public.dar_item(eu, item_novo, 1);
    qtd_final := 1;
  elsif pr.tipo = 'addon' then
    -- addon de um sexo só (Mage = male, Summoner = female): o item já leva o sexo no nome (ex.: addon-2-mage-male)
    -- e ao aplicar ele só libera naquele sexo (aplicar_item, inventario-outfits.sql)
    select o.nome into nome_outfit from public.outfits o where o.id = pr.outfit;
    repetido := public.ja_tem_outfit(eu, 'addon', pr.outfit, pr.addon, pr.sexo);
    item_novo := public.item_outfit('addon', pr.outfit, pr.addon, pr.sexo);
    tem_inv := public.dar_item(eu, item_novo, 1);
    qtd_final := 1;
  elsif pr.tipo = 'item' then
    tem_item := public.dar_item(eu, pr.item, pr.quantidade::integer);
  end if;

  if tipo_final in ('gold_coins', 'points', 'rubini_coins') then
    if tipo_final = 'gold_coins' then update public.perfis set gold_coins = gold_coins + qtd_final where id = eu;
    elsif tipo_final = 'points' then update public.perfis set points = points + qtd_final where id = eu;
    else update public.perfis set rubini_coins = rubini_coins + qtd_final where id = eu; end if;
    insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (eu, tipo_final, qtd_final, motivo);
  end if;

  -- mesmo histórico dos outros baús (aba Baús do extrato)
  insert into public.bau_aberturas (perfil_id, bau_id, tipo, quantidade, outfit, addon, repetido)
    values (eu, b.id, case when pr.tipo = 'item' then pr.item else pr.tipo end,
            case when pr.tipo in ('outfit', 'addon') then 0 else qtd_final end, pr.outfit, pr.addon, false);

  select gold_coins, points, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object(
    'bau', b.id, 'tipo', pr.tipo, 'quantidade', qtd_final, 'moeda', tipo_final,
    'outfit', pr.outfit, 'outfit_nome', nome_outfit, 'addon', pr.addon, 'sexo', pr.sexo, 'repetido', repetido,
    'item', pr.item, 'item_nome', pr.item_nome, 'item_tem', tem_item,
    'inventario', item_novo is not null, 'item_inv', item_novo, 'item_inv_tem', tem_inv,
    'gold_coins', pf.gold_coins, 'points', pf.points, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.abrir_bau_horas(text) from public, anon;
grant execute on function public.abrir_bau_horas(text) to authenticated;

-- 4) Recompensas diárias de dezembro: dia 28 = Baú Mítico, dia 31 = Chave do Baú Mítico
alter table public.season_premios drop constraint if exists season_premios_moeda_check;
alter table public.season_premios add constraint season_premios_moeda_check check (moeda in (
  'points','rubini_coins','gold_coins',
  'bau-twitch','chave-twitch','bau-lendario','chave-lendario','bau-mitico','chave-mitico','bau-prata','chave-prata','boost-exp-50','boost-exp-100'));
update public.season_premios set moeda = 'bau-mitico'   where season_id = '2026-12' and dia = 28;
update public.season_premios set moeda = 'chave-mitico' where season_id = '2026-12' and dia = 31;

-- presente diário com os nomes novos (o resto é igual ao baus-por-horas.sql)
create or replace function public.abrir_presente()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := (select auth.uid());
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  s public.seasons;
  p public.season_premios;
  v_ok uuid;
  v_dia integer;
  v_horas integer;
  v_nomes jsonb := '{"points":"Points","rubini_coins":"Rubini Coins","gold_coins":"Cash",
    "bau-lendario":"Baú Lendário","chave-lendario":"Chave do Baú Lendário",
    "bau-mitico":"Baú Mítico","chave-mitico":"Chave do Baú Mítico","bau-prata":"Baú de Prata",
    "chave-prata":"Chave do Baú de Prata","boost-exp-50":"Boost de 50% de EXP","boost-exp-100":"Boost de 100% de EXP"}';
begin
  if v_id is null then raise exception 'Entre com a Twitch primeiro'; end if;
  select * into s from public.seasons where v_hoje between inicio and fim order by inicio limit 1;
  if s.id is null then raise exception 'Nenhuma season rolando agora'; end if;

  select id into v_ok from public.perfis where id = v_id for update;
  if v_ok is null then raise exception 'Conta não encontrada'; end if;

  if exists (select 1 from public.season_resgates where perfil_id = v_id and data = v_hoje) then
    raise exception 'Presente de hoje já aberto';
  end if;
  select count(*) + 1 into v_dia from public.season_resgates where perfil_id = v_id and season_id = s.id;
  select * into p from public.season_premios where season_id = s.id and dia = v_dia;
  if p.dia is null then raise exception 'Você já abriu todos os presentes da season'; end if;
  v_horas := public.season_horas_minimas(v_dia);
  if public.minutos_na_season(v_id, s.inicio, s.fim) < v_horas * 60 then
    raise exception 'Faltam horas de live: o Dia % precisa de % horas assistidas na season', v_dia, v_horas;
  end if;

  insert into public.season_resgates (perfil_id, season_id, dia, data, moeda, quantidade)
    values (v_id, s.id, v_dia, v_hoje, p.moeda, p.quantidade);
  if p.moeda in ('points','rubini_coins','gold_coins') then
    update public.perfis set
      points       = points       + case when p.moeda = 'points'       then p.quantidade else 0 end,
      rubini_coins = rubini_coins + case when p.moeda = 'rubini_coins' then p.quantidade else 0 end,
      gold_coins   = gold_coins   + case when p.moeda = 'gold_coins'   then p.quantidade else 0 end
    where id = v_id;
    insert into public.extrato (perfil_id, moeda, quantidade, motivo)
      values (v_id, p.moeda, p.quantidade, s.nome || ': presente do Dia ' || v_dia);
  elsif p.moeda like 'bau-%' or p.moeda like 'chave-%' then
    insert into public.inventario (perfil_id, item, quantidade) values (v_id, p.moeda, p.quantidade)
      on conflict (perfil_id, item) do update set quantidade = public.inventario.quantidade + excluded.quantidade, atualizado_em = now();
  elsif p.moeda like 'boost-%' then
    select horas into v_horas from public.loja_boosts where id = substring(p.moeda from 7);
    if v_horas is null then raise exception 'Boost não encontrada'; end if;
    insert into public.boosts_ativos (perfil_id, boost_id, minutos_restantes, atualizado_em)
      values (v_id, substring(p.moeda from 7), v_horas * 60 * p.quantidade, now())
      on conflict (perfil_id, boost_id) do update
        set minutos_restantes = public.boosts_ativos.minutos_restantes + excluded.minutos_restantes,
            atualizado_em = now();
  end if;

  -- 07/12/2026: não dá mais a Chave do Baú Diário (o Baú Diário agora abre com 3 horas de live no dia)
  return (select jsonb_build_object('dia', v_dia, 'moeda', p.moeda, 'quantidade', p.quantidade,
                 'nome_moeda', v_nomes->>p.moeda,
                 'points', points, 'rubini_coins', rubini_coins, 'gold_coins', gold_coins)
            from public.perfis where id = v_id);
end;
$$;
revoke execute on function public.abrir_presente() from public, anon;
grant execute on function public.abrir_presente() to authenticated;

-- 5) Quem já tinha Baú/Chave da Twitch guardado recebe o mesmo tanto em Baú/Chave do Baú Mítico
insert into public.inventario (perfil_id, item, quantidade)
  select perfil_id, case item when 'bau-twitch' then 'bau-mitico' else 'chave-mitico' end, quantidade
    from public.inventario where item in ('bau-twitch', 'chave-twitch') and quantidade > 0
  on conflict (perfil_id, item) do update
    set quantidade = public.inventario.quantidade + excluded.quantidade, atualizado_em = now();
delete from public.inventario where item in ('bau-twitch', 'chave-twitch');

-- 6) Apaga o Baú da Twitch (prêmios e função de abrir). O histórico de quem já abriu fica guardado.
drop function if exists public.abrir_bau_twitch();
drop table if exists public.bau_twitch_premios;

notify pgrst, 'reload schema';

-- Conferência: semanal 1000 e mensal 1000; dia 28 bau-mitico e dia 31 chave-mitico; 0 itens da Twitch sobrando
select bau, sum(chance) as soma_tem_que_dar_1000 from public.bau_periodo_premios group by bau order by bau;
select dia, moeda from public.season_premios where season_id = '2026-12' and dia in (28, 31) order by dia;
select count(*) as itens_da_twitch_sobrando from public.inventario where item in ('bau-twitch', 'chave-twitch');
