-- =====================================================================
-- PRÊMIOS NOVOS dos Baús Diário, Semanal e Mensal (08/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: baus-por-horas.sql, baus-raridade.sql,
-- loja-boosts.sql, boosts-juntar-tempo.sql e bonus-outfits.sql.
--
-- O que muda:
--  * Baú Diário: sai Baú/Chave de Ouro, Platina e Diamante e sai o prêmio de 300 Points.
--    Entra Baú Comum 10%, Chave do Baú Comum 10%, Baú Incomum 5%, Chave do Baú Incomum 5%,
--    Boost +50% EXP (1 hora) 5% e Boost +50% Cash (1 hora) 5%.
--  * Baú Semanal: Points/Cash/Rubini Coins = os do Diário x7. Baú Raro 10%, Chave 10%, Baú Épico 5%, Chave 5%,
--    Boost +100% EXP (1 hora) 5%, Boost +100% Cash (1 hora) 5%.
--    Saem os addons do Mage male e Summoner female. Entram Flamebringer Full, Frostbringer Full,
--    Poisonbringer Full e Energybringer Full (1% cada): outfit + Addon 1 + Addon 2, male e female.
--    Cada um completo dá +1% de EXP e +1% de Cash a cada 10 min de live.
--  * Baú Mensal (refeito): Points/Cash = os do Diário x30. Rubini Coins: 60 RC 0,5%, 30 RC 1%, 10 RC 5%, 5 RC 10%.
--    Baú Lendário 10%, Chave 10%, Baú Mítico 5%, Chave 5%, Boost +100% EXP (3 horas) 5%, Boost +100% Cash (3 horas) 5%,
--    Ferumbras Hat 1% (pacote: Addon 1 + 2 do Mage Male e Addon 1 + 2 do Summoner Female)
--    e Golden Outfit Full 1% (outfit + Addon 1 + Addon 2, male e female).
--  * Boosts e outfits Full/pacote vão pro INVENTÁRIO. A pessoa liga a boost ("Ativar") e aplica o outfit
--    ("Aplicar na conta") quando quiser.
--  * Pra fechar 100% em cada baú, as chances de Points e Cash foram ajustadas (veja os comentários em cada baú).
--  * NADA de ninguém se perde: itens já ganhos, saldos e histórico continuam iguais.
-- =====================================================================

-- 1) Outfits novos (ninguém tem ainda; só saem no Baú Semanal)
insert into public.outfits (id, nome, grupo, ordem) values
  ('flamebringer',  'Flamebringer',  'conquista', 70),
  ('frostbringer',  'Frostbringer',  'conquista', 71),
  ('poisonbringer', 'Poisonbringer', 'conquista', 72),
  ('energybringer', 'Energybringer', 'conquista', 73)
on conflict (id) do update set nome = excluded.nome, grupo = excluded.grupo, ordem = excluded.ordem;

-- bônus de cada um completo (Addon 1 + Addon 2): +1% de Cash e +1% de EXP
insert into public.outfit_bonus (outfit, sexo, cash_pct, exp_pct, ordem) values
  ('flamebringer',  null, 1, 1, 20),
  ('frostbringer',  null, 1, 1, 21),
  ('poisonbringer', null, 1, 1, 22),
  ('energybringer', null, 1, 1, 23)
on conflict (outfit, (coalesce(sexo, ''))) do update set cash_pct = excluded.cash_pct, exp_pct = excluded.exp_pct, ordem = excluded.ordem;

-- 2) BAÚ DIÁRIO. chance em DÉCIMOS de por cento (10 = 1%, 5 = 0,5%). Tem que somar 1000.
--    Pra caber os prêmios novos (40%), as chances de Points e Cash diminuíram (os valores são os mesmos).
delete from public.bau_diario_premios;
insert into public.bau_diario_premios (ordem, tipo, quantidade, outfit, item, item_nome, chance) values
  ( 1, 'points',         30, null, null, null, 150),
  ( 2, 'points',         60, null, null, null,  90),
  ( 3, 'points',        150, null, null, null,  25),
  ( 4, 'gold_coins',  15000, null, null, null, 130),
  ( 5, 'gold_coins',  30000, null, null, null,  80),
  ( 6, 'gold_coins',  80000, null, null, null,  30),
  ( 7, 'gold_coins', 200000, null, null, null,  10),
  ( 8, 'rubini_coins',    1, null, null, null,  10),
  ( 9, 'rubini_coins',    2, null, null, null,   5),
  (10, 'item', 1, null, 'bau-comum',        'Baú Comum',               100),
  (11, 'item', 1, null, 'chave-comum',      'Chave do Baú Comum',      100),
  (12, 'item', 1, null, 'bau-incomum',      'Baú Incomum',              50),
  (13, 'item', 1, null, 'chave-incomum',    'Chave do Baú Incomum',     50),
  (14, 'item', 1, null, 'boost-exp-50-1h',  'Boost +50% EXP (1 hora)',  50),
  (15, 'item', 1, null, 'boost-cash-50-1h', 'Boost +50% Cash (1 hora)', 50),
  -- Outfits Retro (continuam iguais, 1% cada)
  (16, 'outfit', 0, 'retro-knight',   null, null, 10),
  (17, 'outfit', 0, 'retro-citizen',  null, null, 10),
  (18, 'outfit', 0, 'retro-warrior',  null, null, 10),
  (19, 'outfit', 0, 'retro-summoner', null, null, 10),
  (20, 'outfit', 0, 'retro-hunter',   null, null, 10),
  (21, 'outfit', 0, 'retro-mage',     null, null, 10),
  (22, 'outfit', 0, 'retro-nobleman', null, null, 10);

-- 3) BAÚ SEMANAL e BAÚ MENSAL
delete from public.bau_periodo_premios;
insert into public.bau_periodo_premios (bau, ordem, tipo, quantidade, outfit, addon, sexo, item, item_nome, chance) values
  -- SEMANAL: Points/Cash/RC = Diário x7. Os 3% que sobraram foram pros dois prêmios mais comuns (210 Points e 105.000 Cash).
  ('semanal',  1, 'points',           210, null, null, null, null, null, 165),
  ('semanal',  2, 'points',           420, null, null, null, null, null,  90),
  ('semanal',  3, 'points',          1050, null, null, null, null, null,  25),
  ('semanal',  4, 'gold_coins',    105000, null, null, null, null, null, 145),
  ('semanal',  5, 'gold_coins',    210000, null, null, null, null, null,  80),
  ('semanal',  6, 'gold_coins',    560000, null, null, null, null, null,  30),
  ('semanal',  7, 'gold_coins',   1400000, null, null, null, null, null,  10),
  ('semanal',  8, 'rubini_coins',       7, null, null, null, null, null,  10),
  ('semanal',  9, 'rubini_coins',      14, null, null, null, null, null,   5),
  ('semanal', 10, 'item', 1, null, null, null, 'bau-raro',          'Baú Raro',                  100),
  ('semanal', 11, 'item', 1, null, null, null, 'chave-raro',        'Chave do Baú Raro',         100),
  ('semanal', 12, 'item', 1, null, null, null, 'bau-epico',         'Baú Épico',                  50),
  ('semanal', 13, 'item', 1, null, null, null, 'chave-epico',       'Chave do Baú Épico',         50),
  ('semanal', 14, 'item', 1, null, null, null, 'boost-exp-100-1h',  'Boost +100% EXP (1 hora)',   50),
  ('semanal', 15, 'item', 1, null, null, null, 'boost-cash-100-1h', 'Boost +100% Cash (1 hora)',  50),
  ('semanal', 16, 'item', 1, null, null, null, 'full-flamebringer',  'Flamebringer Full',         10),
  ('semanal', 17, 'item', 1, null, null, null, 'full-frostbringer',  'Frostbringer Full',         10),
  ('semanal', 18, 'item', 1, null, null, null, 'full-poisonbringer', 'Poisonbringer Full',        10),
  ('semanal', 19, 'item', 1, null, null, null, 'full-energybringer', 'Energybringer Full',        10),
  -- MENSAL: Points/Cash = Diário x30. Pra fechar 100%, os dois prêmios mais comuns perderam 5% cada (900 Points e 450.000 Cash).
  ('mensal',  1, 'points',            900, null, null, null, null, null, 100),
  ('mensal',  2, 'points',           1800, null, null, null, null, null,  90),
  ('mensal',  3, 'points',           4500, null, null, null, null, null,  25),
  ('mensal',  4, 'gold_coins',     450000, null, null, null, null, null,  80),
  ('mensal',  5, 'gold_coins',     900000, null, null, null, null, null,  80),
  ('mensal',  6, 'gold_coins',    2400000, null, null, null, null, null,  30),
  ('mensal',  7, 'gold_coins',    6000000, null, null, null, null, null,  10),
  ('mensal',  8, 'rubini_coins',        5, null, null, null, null, null, 100),
  ('mensal',  9, 'rubini_coins',       10, null, null, null, null, null,  50),
  ('mensal', 10, 'rubini_coins',       30, null, null, null, null, null,  10),
  ('mensal', 11, 'rubini_coins',       60, null, null, null, null, null,   5),
  ('mensal', 12, 'item', 1, null, null, null, 'bau-lendario',         'Baú Lendário',               100),
  ('mensal', 13, 'item', 1, null, null, null, 'chave-lendario',       'Chave do Baú Lendário',      100),
  ('mensal', 14, 'item', 1, null, null, null, 'bau-mitico',           'Baú Mítico',                  50),
  ('mensal', 15, 'item', 1, null, null, null, 'chave-mitico',         'Chave do Baú Mítico',         50),
  ('mensal', 16, 'item', 1, null, null, null, 'boost-exp-100-3h',     'Boost +100% EXP (3 horas)',   50),
  ('mensal', 17, 'item', 1, null, null, null, 'boost-cash-100-3h',    'Boost +100% Cash (3 horas)',  50),
  ('mensal', 18, 'item', 1, null, null, null, 'pacote-ferumbras-hat', 'Ferumbras Hat',               10),
  ('mensal', 19, 'item', 1, null, null, null, 'full-golden',          'Golden Outfit Full',          10);

-- 4) Ativar boost do Inventário: Boost de EXP do drop (como antes) + as boosts que saem nos baús
--    (boost-exp-50-1h, boost-cash-100-3h etc. = mesma boost da Loja; o tempo soma na vaga do mesmo tipo)
create or replace function public.ativar_boost_item(p_item text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  b public.loja_boosts;
  tem integer;
  resta integer;
  v_id text;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a Twitch primeiro.'); end if;
  if p_item = 'boost-exp' then v_id := 'drop-exp-100';
  elsif p_item ~ '^boost-(exp|cash)-(50|100)-[13]h$' then v_id := substr(p_item, 7);
  else return jsonb_build_object('ok', false, 'erro', 'Esse item não é uma boost.'); end if;
  select * into b from public.loja_boosts where id = v_id;
  if b.id is null then return jsonb_build_object('ok', false, 'erro', 'A boost ainda está sendo preparada. Tente mais tarde.'); end if;

  update public.inventario set quantidade = quantidade - 1, atualizado_em = now()
    where perfil_id = eu and item = p_item and quantidade > 0
    returning quantidade into tem;
  if tem is null then return jsonb_build_object('ok', false, 'erro', 'Você não tem essa boost.'); end if;
  delete from public.inventario where perfil_id = eu and item = p_item and quantidade = 0;

  -- o gatilho boost_na_vaga (boosts-juntar-tempo.sql) põe na vaga certa e soma o tempo
  insert into public.boosts_ativos (perfil_id, boost_id, minutos_restantes, atualizado_em)
    values (eu, b.id, b.horas * 60, now())
    on conflict (perfil_id, boost_id) do update
      set minutos_restantes = public.boosts_ativos.minutos_restantes + excluded.minutos_restantes,
          atualizado_em = now();
  select minutos_restantes into resta from public.boosts_ativos
    where perfil_id = eu and boost_id = 'ativo-' || b.tipo || '-' || b.pct;

  return jsonb_build_object('ok', true, 'item_tem', tem, 'minutos_restantes', coalesce(resta, b.horas * 60),
                            'pct', b.pct, 'tipo', b.tipo, 'horas', b.horas);
end;
$$;
revoke execute on function public.ativar_boost_item(text) from public, anon;
grant execute on function public.ativar_boost_item(text) to authenticated;

-- 5) Aplicar item na conta: agora também "X Full" (outfit + Addon 1 + Addon 2, male e female)
--    e o pacote Ferumbras Hat (Addon 1 + 2 do Mage só Male e Addon 1 + 2 do Summoner só Female)
create or replace function public.aplicar_item(p_item text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  m text[];
  v_tipo text;
  v_outfit text;
  v_addon integer;
  v_sexo text;
  v_bit integer := 0;
  q integer;
  nome_outfit text;
  po public.perfil_outfits;
  ja boolean;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;

  -- pacote Ferumbras Hat
  if p_item = 'pacote-ferumbras-hat' then
    select quantidade into q from public.inventario where perfil_id = eu and item = p_item for update;
    if coalesce(q, 0) < 1 then return jsonb_build_object('ok', false, 'erro', 'Você não tem mais esse item.'); end if;
    ja := public.ja_tem_outfit(eu, 'addon', 'mage', 1, 'male') and public.ja_tem_outfit(eu, 'addon', 'mage', 2, 'male')
      and public.ja_tem_outfit(eu, 'addon', 'summoner', 1, 'female') and public.ja_tem_outfit(eu, 'addon', 'summoner', 2, 'female');
    if ja then
      return jsonb_build_object('ok', false, 'erro', 'Você já tem tudo do Ferumbras Hat na sua conta. Guarde o item: em breve vai dar pra vender ou trocar.');
    end if;
    update public.inventario set quantidade = quantidade - 1, atualizado_em = now() where perfil_id = eu and item = p_item;
    insert into public.perfil_outfits (perfil_id, outfit, tem_outfit, addons, motivo) values
      (eu, 'mage',     true, 12, 'Aplicou do Inventário (Ferumbras Hat)'),
      (eu, 'summoner', true, 48, 'Aplicou do Inventário (Ferumbras Hat)')
      on conflict (perfil_id, outfit) do update
        set tem_outfit = true, addons = public.perfil_outfits.addons | excluded.addons, ganho_em = now();
    return jsonb_build_object('ok', true, 'tipo', 'pacote', 'item', p_item, 'item_tem', q - 1, 'outfit_nome', 'Ferumbras Hat');
  end if;

  -- X Full: outfit + os 2 addons, nos dois sexos
  if p_item like 'full-%' then
    v_outfit := substr(p_item, 6);
    select o.nome into nome_outfit from public.outfits o where o.id = v_outfit;
    if nome_outfit is null then return jsonb_build_object('ok', false, 'erro', 'Esse outfit não existe.'); end if;
    select quantidade into q from public.inventario where perfil_id = eu and item = p_item for update;
    if coalesce(q, 0) < 1 then return jsonb_build_object('ok', false, 'erro', 'Você não tem mais esse item.'); end if;
    select * into po from public.perfil_outfits where perfil_id = eu and outfit = v_outfit;
    if coalesce(po.tem_outfit, false) and public.addons_do_sexo(po.addons, 'male') = 3 and public.addons_do_sexo(po.addons, 'female') = 3 then
      return jsonb_build_object('ok', false, 'erro', 'Você já tem esse outfit completo na conta. Guarde o item: em breve vai dar pra vender ou trocar.');
    end if;
    update public.inventario set quantidade = quantidade - 1, atualizado_em = now() where perfil_id = eu and item = p_item;
    insert into public.perfil_outfits (perfil_id, outfit, tem_outfit, addons, motivo)
      values (eu, v_outfit, true, 3, 'Aplicou do Inventário (Full)')
      on conflict (perfil_id, outfit) do update
        set tem_outfit = true, addons = public.perfil_outfits.addons | 3, ganho_em = now();
    return jsonb_build_object('ok', true, 'tipo', 'full', 'outfit', v_outfit, 'outfit_nome', nome_outfit || ' Full',
      'item', p_item, 'item_tem', q - 1);
  end if;

  -- outfit ou addon sozinho (igual antes)
  if p_item like 'outfit-%' then
    v_tipo := 'outfit'; v_outfit := substr(p_item, 8);
  else
    m := regexp_match(p_item, '^addon-([12])-(.+?)(?:-(male|female))?$');
    if m is null then return jsonb_build_object('ok', false, 'erro', 'Esse item não pode ser aplicado.'); end if;
    v_tipo := 'addon'; v_addon := m[1]::integer; v_outfit := m[2]; v_sexo := m[3];
    v_bit := case v_sexo when 'male' then v_addon << 2 when 'female' then v_addon << 4 else v_addon end;
  end if;
  select o.nome into nome_outfit from public.outfits o where o.id = v_outfit;
  if nome_outfit is null then return jsonb_build_object('ok', false, 'erro', 'Esse outfit não existe.'); end if;

  select quantidade into q from public.inventario where perfil_id = eu and item = p_item for update;
  if coalesce(q, 0) < 1 then return jsonb_build_object('ok', false, 'erro', 'Você não tem mais esse item.'); end if;
  if public.ja_tem_outfit(eu, v_tipo, v_outfit, v_addon, v_sexo) then
    return jsonb_build_object('ok', false, 'erro', 'Você já tem isso na sua conta. Guarde o item: em breve vai dar pra vender ou trocar.');
  end if;

  update public.inventario set quantidade = quantidade - 1, atualizado_em = now() where perfil_id = eu and item = p_item;
  insert into public.perfil_outfits (perfil_id, outfit, tem_outfit, addons, motivo)
    values (eu, v_outfit, true, v_bit, 'Aplicou do Inventário')
    on conflict (perfil_id, outfit) do update
      set tem_outfit = true, addons = public.perfil_outfits.addons | excluded.addons, ganho_em = now();

  return jsonb_build_object('ok', true, 'tipo', v_tipo, 'outfit', v_outfit, 'outfit_nome', nome_outfit,
    'addon', v_addon, 'sexo', v_sexo, 'item', p_item, 'item_tem', q - 1);
end;
$$;
revoke execute on function public.aplicar_item(text) from public, anon;
grant execute on function public.aplicar_item(text) to authenticated;

notify pgrst, 'reload schema';

-- Conferência: as 3 linhas têm que dar 1000
select 'diario' as bau, sum(chance) as soma_tem_que_dar_1000 from public.bau_diario_premios
union all
select bau, sum(chance) from public.bau_periodo_premios group by bau
order by 1;
