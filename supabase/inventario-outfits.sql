-- ATENÇÃO (07/12/2026): abrir_bau_diario deste arquivo foi trocada em baus-por-horas.sql (Baú Diário por horas, sem chave).
--   Se rodar este arquivo de novo, rode baus-por-horas.sql depois.
-- =====================================================================
-- Outfits e addons viram ITEM do Inventário (07/12/2026)
-- Rode este arquivo DEPOIS de baus-loja.sql, bau-diario.sql e bau-twitch.sql
-- (ele troca as funções de abrir baú desses arquivos).
--
--  * Outfit ou addon que sai num baú vai pro Inventário (tabela inventario), como item:
--      outfit-<outfit>                 ex.: outfit-golden
--      addon-<1|2>-<outfit>            vale male e female   ex.: addon-1-mage
--      addon-<1|2>-<outfit>-male       só male               ex.: addon-2-mage-male (Ferumbras' Hat)
--      addon-<1|2>-<outfit>-female     só female
--  * A pessoa APLICA o item na conta quando quiser (aplicar_item): o item some do Inventário
--    e o outfit/addon fica liberado no Set outfit pra sempre. Addon libera o outfit junto.
--  * Se sair um repetido (que a pessoa já aplicou), ele fica guardado no Inventário
--    (não devolve mais Cash). Vender/trocar: em breve.
--  * Quem já tinha outfits liberados continua com eles (nada muda no Set outfit).
-- =====================================================================

-- 1) Nome do item a partir do prêmio
create or replace function public.item_outfit(p_tipo text, p_outfit text, p_addon integer, p_sexo text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p_tipo = 'outfit' then 'outfit-' || p_outfit
              else 'addon-' || p_addon || '-' || p_outfit || coalesce('-' || p_sexo, '') end;
$$;

-- 2) Põe 1 item no Inventário e devolve quantos a pessoa tem agora
create or replace function public.dar_item(p_perfil uuid, p_item text, p_qtd integer default 1)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare tem integer;
begin
  insert into public.inventario (perfil_id, item, quantidade)
    values (p_perfil, p_item, p_qtd)
    on conflict (perfil_id, item) do update
      set quantidade = public.inventario.quantidade + excluded.quantidade, atualizado_em = now()
    returning quantidade into tem;
  return tem;
end;
$$;
revoke execute on function public.dar_item(uuid, text, integer) from public, anon, authenticated;

-- 3) A pessoa já tem esse outfit/addon aplicado na conta?
create or replace function public.ja_tem_outfit(p_perfil uuid, p_tipo text, p_outfit text, p_addon integer, p_sexo text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare po public.perfil_outfits;
begin
  select * into po from public.perfil_outfits where perfil_id = p_perfil and outfit = p_outfit;
  if po.perfil_id is null then return false; end if;
  if p_tipo = 'outfit' then return coalesce(po.tem_outfit, false); end if;
  if p_sexo is null then
    return public.addons_do_sexo(po.addons, 'male') & public.addons_do_sexo(po.addons, 'female') & p_addon <> 0;
  end if;
  return public.addons_do_sexo(po.addons, p_sexo) & p_addon <> 0;
end;
$$;
revoke execute on function public.ja_tem_outfit(uuid, text, text, integer, text) from public, anon, authenticated;

-- 4) Aplicar um item de outfit/addon na conta (some 1 do Inventário)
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
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;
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

-- 5) Baús da Loja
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
    -- Addon 2 Summoner só male e Addon 2 Mage só female (o chapéu do outro sexo é do Baú da Twitch)
    sexo_addon := case when pr.addon = 2 and pr.outfit = 'summoner' then 'male' when pr.addon = 2 and pr.outfit = 'mage' then 'female' end;
    repetido := public.ja_tem_outfit(eu, 'addon', pr.outfit, pr.addon, sexo_addon);
    item_novo := public.item_outfit('addon', pr.outfit, pr.addon, sexo_addon);
    tem_item := public.dar_item(eu, item_novo, 1);
    qtd_final := 1;
  end if;

  if tipo_final in ('gold_coins', 'points', 'rubini_coins') then
    if tipo_final = 'gold_coins' then update public.perfis set gold_coins = gold_coins + qtd_final where id = eu;
    elsif tipo_final = 'points' then update public.perfis set points = points + qtd_final where id = eu;
    else update public.perfis set rubini_coins = rubini_coins + qtd_final where id = eu; end if;
    insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (eu, tipo_final, qtd_final, motivo);
  end if;

  insert into public.bau_aberturas (perfil_id, bau_id, tipo, quantidade, outfit, addon, repetido)
    values (eu, b.id, pr.tipo, case when pr.tipo = 'addon' then 0 else qtd_final end, pr.outfit, pr.addon, false);

  select gold_coins, points, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object(
    'bau', b.id, 'tipo', pr.tipo, 'quantidade', qtd_final, 'moeda', tipo_final,
    'outfit', pr.outfit, 'outfit_nome', nome_outfit, 'addon', pr.addon, 'sexo', sexo_addon, 'repetido', repetido,
    'inventario', item_novo is not null, 'item_inv', item_novo, 'item_inv_tem', tem_item,
    'gold_coins', pf.gold_coins, 'points', pf.points, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.abrir_bau(text) from public, anon;
grant execute on function public.abrir_bau(text) to authenticated;

-- 6) Baú Diário
create or replace function public.abrir_bau_diario()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  pr public.bau_diario_premios;
  q_chave integer;
  sorteio integer;
  acumulado integer := 0;
  repetido boolean := false;
  tipo_final text;
  qtd_final bigint;
  tem_item integer;
  item_novo text;
  tem_inv integer;
  pf record;
  nome_outfit text;
  motivo text := 'Abriu o Baú Diário';
begin
  if eu is null then raise exception 'Entre com a Twitch primeiro'; end if;

  select quantidade into q_chave from public.inventario where perfil_id = eu and item = 'chave-diario' for update;
  if coalesce(q_chave, 0) < 1 then raise exception 'Você não tem a chave desse baú'; end if;
  update public.inventario set quantidade = quantidade - 1, atualizado_em = now()
    where perfil_id = eu and item = 'chave-diario';

  sorteio := 1 + floor(random() * 1000)::integer;
  for pr in select * from public.bau_diario_premios order by ordem loop
    acumulado := acumulado + pr.chance;
    exit when sorteio <= acumulado;
  end loop;

  tipo_final := pr.tipo;
  qtd_final := pr.quantidade;

  if pr.tipo = 'outfit' then
    select o.nome into nome_outfit from public.outfits o where o.id = pr.outfit;
    repetido := public.ja_tem_outfit(eu, 'outfit', pr.outfit, null, null);
    item_novo := public.item_outfit('outfit', pr.outfit, null, null);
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

  insert into public.bau_aberturas (perfil_id, bau_id, tipo, quantidade, outfit, addon, repetido)
    values (eu, 'diario', case when pr.tipo = 'item' then pr.item else pr.tipo end, case when pr.tipo = 'outfit' then 0 else qtd_final end, pr.outfit, null, false);

  select gold_coins, points, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object(
    'bau', 'diario', 'tipo', pr.tipo, 'quantidade', qtd_final, 'moeda', tipo_final,
    'outfit', pr.outfit, 'outfit_nome', nome_outfit, 'repetido', repetido,
    'item', pr.item, 'item_nome', pr.item_nome, 'item_tem', tem_item,
    'inventario', item_novo is not null, 'item_inv', item_novo, 'item_inv_tem', tem_inv,
    'chaves', q_chave - 1,
    'gold_coins', pf.gold_coins, 'points', pf.points, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.abrir_bau_diario() from public, anon;
grant execute on function public.abrir_bau_diario() to authenticated;

-- 7) Baú da Twitch
create or replace function public.abrir_bau_twitch()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  pr public.bau_twitch_premios;
  q_bau integer;
  q_chave integer;
  sorteio integer;
  acumulado integer := 0;
  repetido boolean := false;
  tipo_final text;
  qtd_final bigint;
  tem_item integer;
  item_novo text;
  tem_inv integer;
  pf record;
  nome_outfit text;
  motivo text := 'Abriu o Baú da Twitch';
begin
  if eu is null then raise exception 'Entre com a Twitch primeiro'; end if;

  select quantidade into q_bau from public.inventario where perfil_id = eu and item = 'bau-twitch' for update;
  if coalesce(q_bau, 0) < 1 then raise exception 'Você não tem esse baú'; end if;
  select quantidade into q_chave from public.inventario where perfil_id = eu and item = 'chave-twitch' for update;
  if coalesce(q_chave, 0) < 1 then raise exception 'Você não tem a chave desse baú'; end if;
  update public.inventario set quantidade = quantidade - 1, atualizado_em = now()
    where perfil_id = eu and item in ('bau-twitch', 'chave-twitch');

  sorteio := 1 + floor(random() * 10000)::integer;
  for pr in select * from public.bau_twitch_premios order by ordem loop
    acumulado := acumulado + pr.chance;
    exit when sorteio <= acumulado;
  end loop;

  tipo_final := pr.tipo;
  qtd_final := pr.quantidade;

  if pr.tipo in ('addon', 'outfit') then
    select o.nome into nome_outfit from public.outfits o where o.id = pr.outfit;
    repetido := public.ja_tem_outfit(eu, pr.tipo, pr.outfit, pr.addon, pr.sexo);
    item_novo := public.item_outfit(pr.tipo, pr.outfit, pr.addon, pr.sexo);
    tem_inv := public.dar_item(eu, item_novo, 1);
    qtd_final := 1;
  elsif pr.tipo = 'item' then
    tem_item := public.dar_item(eu, pr.item, pr.quantidade::integer);
  end if;

  if tipo_final in ('gold_coins', 'rubini_coins') then
    if tipo_final = 'gold_coins' then update public.perfis set gold_coins = gold_coins + qtd_final where id = eu;
    else update public.perfis set rubini_coins = rubini_coins + qtd_final where id = eu; end if;
    insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (eu, tipo_final, qtd_final, motivo);
  end if;

  insert into public.bau_aberturas (perfil_id, bau_id, tipo, quantidade, outfit, addon, repetido)
    values (eu, 'twitch', case when pr.tipo = 'item' then pr.item else pr.tipo end, case when pr.tipo in ('addon', 'outfit') then 0 else qtd_final end, pr.outfit, pr.addon, false);

  select gold_coins, points, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object(
    'bau', 'twitch', 'tipo', pr.tipo, 'quantidade', qtd_final, 'moeda', tipo_final,
    'outfit', pr.outfit, 'outfit_nome', nome_outfit, 'addon', pr.addon, 'sexo', pr.sexo, 'repetido', repetido,
    'item', pr.item, 'item_nome', pr.item_nome, 'item_tem', tem_item,
    'inventario', item_novo is not null, 'item_inv', item_novo, 'item_inv_tem', tem_inv,
    'baus', q_bau - 1, 'chaves', q_chave - 1,
    'gold_coins', pf.gold_coins, 'points', pf.points, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.abrir_bau_twitch() from public, anon;
grant execute on function public.abrir_bau_twitch() to authenticated;

notify pgrst, 'reload schema';

-- Conferência: tem que aparecer 4 linhas (aplicar_item, dar_item, item_outfit, ja_tem_outfit)
select proname from pg_proc where pronamespace = 'public'::regnamespace
  and proname in ('aplicar_item', 'dar_item', 'item_outfit', 'ja_tem_outfit') order by 1;
