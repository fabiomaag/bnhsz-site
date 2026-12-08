-- =====================================================================
-- AURAS (08/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: baus-premios-novos.sql.
--
-- O que muda:
--  * Aura = moldura animada em volta da foto da Minha conta, do Meu outfit, do outfit nos Rankings
--    e no painel Top 5. Primeiras 4: Fogo, Energia, Gelo e Veneno.
--  * No Baú Semanal, os 4 "Bringer Full" (1% cada) viram as 4 auras (1% cada). As outras chances não mudam.
--  * A aura vai pro INVENTÁRIO (item aura-fogo, aura-energia, aura-gelo, aura-veneno).
--    "Aplicar na conta" libera ela pra sempre; depois a pessoa escolhe no Set outfit (aba Auras) ou "Nenhuma".
--  * Aura é só visual (não dá bônus de EXP nem de Cash).
--  * Quem já tinha ganhado algum Bringer Full recebe a aura do mesmo elemento no lugar
--    (Flamebringer = Fogo, Energybringer = Energia, Frostbringer = Gelo, Poisonbringer = Veneno).
-- =====================================================================

-- 1) As auras que existem
create table if not exists public.auras (
  id text primary key,
  nome text not null,
  ordem integer not null default 0
);
alter table public.auras enable row level security;
grant select on public.auras to anon, authenticated;
drop policy if exists "Ver as auras" on public.auras;
create policy "Ver as auras" on public.auras for select to anon, authenticated using (true);

insert into public.auras (id, nome, ordem) values
  ('fogo',    'Aura de Fogo',    1),
  ('energia', 'Aura de Energia', 2),
  ('gelo',    'Aura de Gelo',    3),
  ('veneno',  'Aura de Veneno',  4)
on conflict (id) do update set nome = excluded.nome, ordem = excluded.ordem;

-- 2) Auras que cada pessoa já aplicou na conta (cada um só vê as próprias)
create table if not exists public.perfil_auras (
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  aura text not null references public.auras(id) on delete cascade,
  motivo text,
  ganho_em timestamptz not null default now(),
  primary key (perfil_id, aura)
);
alter table public.perfil_auras enable row level security;
revoke all on public.perfil_auras from anon;
revoke insert, update, delete on public.perfil_auras from authenticated;
grant select on public.perfil_auras to authenticated;
drop policy if exists "Ver as proprias auras" on public.perfil_auras;
create policy "Ver as proprias auras" on public.perfil_auras
  for select to authenticated using (perfil_id = (select auth.uid()));

-- aura que a pessoa está usando (vazio = nenhuma)
alter table public.perfis add column if not exists aura text;

-- 3) Escolher a aura (ou nenhuma): o banco confere se a pessoa tem
create or replace function public.salvar_aura(p_aura text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;
  p_aura := nullif(trim(coalesce(p_aura, '')), '');
  if p_aura is not null and not exists (select 1 from public.perfil_auras where perfil_id = eu and aura = p_aura) then
    return jsonb_build_object('ok', false, 'erro', 'Você ainda não tem essa aura.');
  end if;
  update public.perfis set aura = p_aura where id = eu;
  return jsonb_build_object('ok', true, 'aura', p_aura);
end;
$$;
revoke execute on function public.salvar_aura(text) from public, anon;
grant execute on function public.salvar_aura(text) to authenticated;

-- 4) Quem já tinha Bringer recebe a aura do mesmo elemento
--    (item guardado no Inventário vira item de aura; outfit já aplicado vira aura aplicada)
insert into public.inventario (perfil_id, item, quantidade, atualizado_em)
  select i.perfil_id,
         case i.item when 'full-flamebringer' then 'aura-fogo' when 'full-energybringer' then 'aura-energia'
                     when 'full-frostbringer' then 'aura-gelo' else 'aura-veneno' end,
         i.quantidade, now()
    from public.inventario i
   where i.item in ('full-flamebringer', 'full-energybringer', 'full-frostbringer', 'full-poisonbringer') and i.quantidade > 0
  on conflict (perfil_id, item) do update
    set quantidade = public.inventario.quantidade + excluded.quantidade, atualizado_em = now();
delete from public.inventario where item in ('full-flamebringer', 'full-energybringer', 'full-frostbringer', 'full-poisonbringer');

do $$
begin
  if to_regclass('public.perfil_outfits') is not null then
    insert into public.perfil_auras (perfil_id, aura, motivo)
      select po.perfil_id,
             case po.outfit when 'flamebringer' then 'fogo' when 'energybringer' then 'energia'
                            when 'frostbringer' then 'gelo' else 'veneno' end,
             'Trocou o Bringer pela aura'
        from public.perfil_outfits po
       where po.outfit in ('flamebringer', 'energybringer', 'frostbringer', 'poisonbringer') and po.tem_outfit
      on conflict (perfil_id, aura) do nothing;
    delete from public.perfil_outfits where outfit in ('flamebringer', 'energybringer', 'frostbringer', 'poisonbringer');
  end if;
  update public.perfis set outfit = 'citizen', outfit_addons = 0
   where outfit in ('flamebringer', 'energybringer', 'frostbringer', 'poisonbringer');
  if to_regclass('public.outfit_bonus') is not null then
    delete from public.outfit_bonus where outfit in ('flamebringer', 'energybringer', 'frostbringer', 'poisonbringer');
  end if;
  delete from public.outfits where id in ('flamebringer', 'energybringer', 'frostbringer', 'poisonbringer');
end $$;

-- 5) BAÚ SEMANAL: os 4 Bringer Full viram as 4 auras (mesma chance: 1% cada = 10)
delete from public.bau_periodo_premios
 where bau = 'semanal' and (item in ('full-flamebringer', 'full-energybringer', 'full-frostbringer', 'full-poisonbringer') or item like 'aura-%');
insert into public.bau_periodo_premios (bau, ordem, tipo, quantidade, outfit, addon, sexo, item, item_nome, chance) values
  ('semanal', 16, 'item', 1, null, null, null, 'aura-fogo',    'Aura de Fogo',    10),
  ('semanal', 17, 'item', 1, null, null, null, 'aura-energia', 'Aura de Energia', 10),
  ('semanal', 18, 'item', 1, null, null, null, 'aura-gelo',    'Aura de Gelo',    10),
  ('semanal', 19, 'item', 1, null, null, null, 'aura-veneno',  'Aura de Veneno',  10);

-- 6) Aplicar item na conta: agora também as auras (o resto continua igual ao baus-premios-novos.sql)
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
  v_aura public.auras;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;

  -- aura (aura-fogo, aura-energia, aura-gelo, aura-veneno)
  if p_item like 'aura-%' then
    select * into v_aura from public.auras where id = substr(p_item, 6);
    if v_aura.id is null then return jsonb_build_object('ok', false, 'erro', 'Essa aura não existe.'); end if;
    select quantidade into q from public.inventario where perfil_id = eu and item = p_item for update;
    if coalesce(q, 0) < 1 then return jsonb_build_object('ok', false, 'erro', 'Você não tem mais esse item.'); end if;
    if exists (select 1 from public.perfil_auras where perfil_id = eu and aura = v_aura.id) then
      return jsonb_build_object('ok', false, 'erro', 'Você já tem essa aura na conta. Guarde o item: em breve vai dar pra vender ou trocar.');
    end if;
    update public.inventario set quantidade = quantidade - 1, atualizado_em = now() where perfil_id = eu and item = p_item;
    insert into public.perfil_auras (perfil_id, aura, motivo) values (eu, v_aura.id, 'Aplicou do Inventário');
    return jsonb_build_object('ok', true, 'tipo', 'aura', 'aura', v_aura.id, 'outfit_nome', v_aura.nome,
      'item', p_item, 'item_tem', q - 1);
  end if;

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

  -- outfit ou addon sozinho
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

-- 7) Rankings e Top 5: o outfit de cada pessoa agora leva a aura junto (só se ela tiver a aura)
create or replace function public.outfit_do_ranking(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  p public.perfis;
  o public.outfits;
  po public.perfil_outfits;
  ad integer;
  v_aura text;
begin
  select * into p from public.perfis where id = p_id;
  if not found then return null; end if;
  select pa.aura into v_aura from public.perfil_auras pa where pa.perfil_id = p_id and pa.aura = p.aura;
  select * into o from public.outfits where id = p.outfit;
  select * into po from public.perfil_outfits where perfil_id = p_id and outfit = p.outfit;
  if o.id is null or not (o.grupo = 'livre'
                          or (o.grupo = 'sub' and public.eh_sub(p_id))
                          or coalesce(po.tem_outfit, false)) then
    return jsonb_build_object('outfit', 'citizen', 'sexo', p.outfit_sexo, 'cores', to_jsonb(p.outfit_cores), 'addons', 0, 'aura', v_aura);
  end if;
  ad := coalesce(p.outfit_addons, 0) & public.addons_do_sexo(po.addons, p.outfit_sexo);
  return jsonb_build_object('outfit', p.outfit, 'sexo', p.outfit_sexo, 'cores', to_jsonb(p.outfit_cores), 'addons', ad, 'aura', v_aura);
end;
$$;
revoke execute on function public.outfit_do_ranking(uuid) from public, anon, authenticated;

notify pgrst, 'reload schema';

-- Conferência: tem que aparecer as 4 auras no Baú Semanal e a soma tem que dar 1000
select item_nome, chance from public.bau_periodo_premios where bau = 'semanal' and item like 'aura-%'
union all
select 'SOMA DO SEMANAL (tem que dar 1000)', sum(chance) from public.bau_periodo_premios where bau = 'semanal';
