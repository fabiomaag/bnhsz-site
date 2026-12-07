-- !!! NÃO RODE MAIS ESTE ARQUIVO (07/12/2026) !!!
-- O Baú da Twitch foi APAGADO em baus-raridade.sql: os prêmios dele viraram os do Baú Mensal (sem o Golden Outfit).
-- Fica aqui só de histórico (a função addons_do_sexo e o salvar_outfit daqui continuam valendo no banco).
-- ATENÇÃO (07/12/2026): as funções de abrir baú deste arquivo foram trocadas em inventario-outfits.sql
-- (outfit e addon viram item do Inventário). Se rodar este arquivo de novo, rode inventario-outfits.sql depois.
-- =====================================================================
-- bnhsz.com.br: BAÚ DA TWITCH (abre com o Baú da Twitch + a Chave da Twitch) — pode rodar mais de uma vez sem problema.
-- Precisa ter rodado antes: baus.sql (inventario), outfit.sql (outfits) e baus-loja.sql (bau_aberturas).
-- Regras (pedido do BNH em 01/12/2026):
--   * abrir gasta 1 Baú da Twitch e 1 Chave da Twitch (os dois vêm nas recompensas diárias de dezembro, dia 28 e dia 31)
--   * Addon 2 Mage (male) e Addon 2 Summoner (female): liberam o outfit e o addon 2 SÓ NAQUELE SEXO
--     (o Ferumbras' Hat do Tibia só existe no Mage male e no Summoner female)
--   * Golden Outfit (male e female): fica trancado no Set outfit até sair aqui
--   * Baú/Chave Lendária e Mítica vão pro inventário da página Baús
--   * addon ou outfit repetido devolve Cash (coluna devolve_repetido)
-- Pra mudar uma chance ou valor depois, é só mudar a tabela bau_twitch_premios.
-- =====================================================================

-- 0) Addon que vale só pra um sexo (pedido do BNH em 01/12/2026)
--    perfil_outfits.addons: 1 = addon 1, 2 = addon 2 (os dois valem male e female)
--                           4 = addon 1 só male, 8 = addon 2 só male, 16 = addon 1 só female, 32 = addon 2 só female
alter table public.perfil_outfits drop constraint if exists perfil_outfits_addons_check;
alter table public.perfil_outfits add constraint perfil_outfits_addons_check check (addons between 0 and 63);

-- addons que a pessoa pode usar num sexo (devolve 0 a 3)
create or replace function public.addons_do_sexo(p_addons integer, p_sexo text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select (coalesce(p_addons, 0) & 3) | ((coalesce(p_addons, 0) >> (case when p_sexo = 'female' then 4 else 2 end)) & 3);
$$;

-- Salvar o outfit agora confere o addon no sexo escolhido
create or replace function public.salvar_outfit(p_outfit text, p_sexo text, p_cores integer[], p_addons integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  o public.outfits;
  po public.perfil_outfits;
  i integer;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;
  if p_sexo not in ('male', 'female') then return jsonb_build_object('ok', false, 'erro', 'Escolha male ou female.'); end if;
  if p_cores is null or array_length(p_cores, 1) <> 4 then return jsonb_build_object('ok', false, 'erro', 'Cores inválidas.'); end if;
  foreach i in array p_cores loop
    if i is null or i < 0 or i > 132 then return jsonb_build_object('ok', false, 'erro', 'Cores inválidas.'); end if;
  end loop;
  p_addons := coalesce(p_addons, 0);
  if p_addons < 0 or p_addons > 3 then return jsonb_build_object('ok', false, 'erro', 'Addon inválido.'); end if;

  select * into o from public.outfits where id = p_outfit;
  if not found then return jsonb_build_object('ok', false, 'erro', 'Esse outfit não existe.'); end if;
  select * into po from public.perfil_outfits where perfil_id = eu and outfit = p_outfit;

  if not (o.grupo = 'livre'
          or (o.grupo = 'sub' and public.eh_sub(eu))
          or coalesce(po.tem_outfit, false)) then
    return jsonb_build_object('ok', false, 'erro', case when o.grupo = 'sub' then 'Esse outfit é só para subs do canal.' else 'Você ainda não conquistou esse outfit.' end);
  end if;
  if (p_addons & ~public.addons_do_sexo(po.addons, p_sexo)) <> 0 then
    return jsonb_build_object('ok', false, 'erro', 'Você ainda não conquistou esse addon nesse sexo.');
  end if;

  update public.perfis
    set outfit = p_outfit, outfit_sexo = p_sexo, outfit_cores = p_cores, outfit_addons = p_addons
    where id = eu;
  return jsonb_build_object('ok', true);
end;
$$;
revoke execute on function public.salvar_outfit(text, text, integer[], integer) from public, anon;
grant execute on function public.salvar_outfit(text, text, integer[], integer) to authenticated;

-- 1) Golden Outfit no Set outfit (fica trancado até sair no Baú da Twitch)
insert into public.outfits (id, nome, grupo, ordem) values
  ('golden', 'Golden Outfit', 'conquista', 60)
on conflict (id) do update set nome = excluded.nome, grupo = excluded.grupo, ordem = excluded.ordem;

-- 2) Prêmios do Baú da Twitch. chance em CENTÉSIMOS de por cento (100 = 1%, 20 = 0,2%). Tem que somar 10000.
create table if not exists public.bau_twitch_premios (
  ordem integer primary key,
  tipo text not null check (tipo in ('gold_coins', 'rubini_coins', 'addon', 'outfit', 'item')),
  quantidade bigint not null default 0,
  outfit text,             -- só pra addon e outfit
  addon integer,           -- 1 ou 2, só pra addon
  sexo text,               -- male / female: o addon só vale nesse sexo (vazio = vale nos dois)
  item text,               -- só pra item (ex.: bau-lendario)
  item_nome text,
  devolve_repetido bigint, -- Cash que volta se o addon/outfit for repetido
  chance integer not null check (chance > 0)
);
alter table public.bau_twitch_premios enable row level security;
revoke insert, update, delete on public.bau_twitch_premios from anon, authenticated;
grant select on public.bau_twitch_premios to anon, authenticated;
drop policy if exists "Ver os premios do bau da twitch" on public.bau_twitch_premios;
create policy "Ver os premios do bau da twitch" on public.bau_twitch_premios for select to anon, authenticated using (true);

delete from public.bau_twitch_premios;
insert into public.bau_twitch_premios (ordem, tipo, quantidade, outfit, addon, sexo, item, item_nome, devolve_repetido, chance) values
  -- Rubini Coins (48,5%)
  ( 1, 'rubini_coins',     200, null,     null, null,     null,            null,             null,      50),
  ( 2, 'rubini_coins',     100, null,     null, null,     null,            null,             null,     100),
  ( 3, 'rubini_coins',      50, null,     null, null,     null,            null,             null,     200),
  ( 4, 'rubini_coins',      25, null,     null, null,     null,            null,             null,    1500),
  ( 5, 'rubini_coins',      20, null,     null, null,     null,            null,             null,    3000),
  -- Cash (33,5%)
  ( 6, 'gold_coins',   5000000, null,     null, null,     null,            null,             null,     250),
  ( 7, 'gold_coins',   2500000, null,     null, null,     null,            null,             null,     500),
  ( 8, 'gold_coins',   1000000, null,     null, null,     null,            null,             null,    1000),
  ( 9, 'gold_coins',    700800, null,     null, null,     null,            null,             null,    1600),
  -- Addons com Ferumbras' Hat (0,5% cada) e Golden Outfit (1%)
  (10, 'addon',              0, 'mage',      2, 'male',   null,            null,          5000000,      50),
  (11, 'addon',              0, 'summoner',  2, 'female', null,            null,          5000000,      50),
  (12, 'outfit',             0, 'golden', null, null,     null,            null,          2500000,     100),
  -- Baús e chaves especiais (16%)
  (13, 'item',               1, null,     null, null,     'bau-lendario',  'Baú Lendário',   null,     500),
  (14, 'item',               1, null,     null, null,     'bau-mitico',    'Baú Mítico',     null,     300),
  (15, 'item',               1, null,     null, null,     'chave-lendario','Chave Lendária', null,     500),
  (16, 'item',               1, null,     null, null,     'chave-mitico',  'Chave Mítica',   null,     300);

-- 3) Abrir o Baú da Twitch: gasta 1 baú + 1 chave e sorteia o prêmio (nome único pra não bater com abrir_bau / abrir_bau_diario)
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
  ja integer;
  bit integer;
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

  -- sorteio de 1 a 10000 feito aqui no servidor
  sorteio := 1 + floor(random() * 10000)::integer;
  for pr in select * from public.bau_twitch_premios order by ordem loop
    acumulado := acumulado + pr.chance;
    exit when sorteio <= acumulado;
  end loop;

  tipo_final := pr.tipo;
  qtd_final := pr.quantidade;

  if pr.tipo = 'addon' then
    select o.nome into nome_outfit from public.outfits o where o.id = pr.outfit;
    select addons into ja from public.perfil_outfits where perfil_id = eu and outfit = pr.outfit;
    -- addon de um sexo só: male = addon x4, female = addon x16 (ver o passo 0)
    bit := case pr.sexo when 'male' then pr.addon << 2 when 'female' then pr.addon << 4 else pr.addon end;
    if public.addons_do_sexo(ja, coalesce(pr.sexo, 'male')) & public.addons_do_sexo(ja, coalesce(pr.sexo, 'female')) & pr.addon <> 0 then
      repetido := true;
      tipo_final := 'gold_coins';
      qtd_final := coalesce(pr.devolve_repetido, 5000000);
      motivo := motivo || ' (addon ' || pr.addon || ' ' || coalesce(nome_outfit, pr.outfit) || ' repetido)';
    else
      insert into public.perfil_outfits (perfil_id, outfit, tem_outfit, addons, motivo)
        values (eu, pr.outfit, true, bit, motivo)
        on conflict (perfil_id, outfit) do update
          set tem_outfit = true, addons = public.perfil_outfits.addons | excluded.addons, ganho_em = now();
    end if;
  elsif pr.tipo = 'outfit' then
    select o.nome into nome_outfit from public.outfits o where o.id = pr.outfit;
    if exists (select 1 from public.perfil_outfits where perfil_id = eu and outfit = pr.outfit and tem_outfit) then
      repetido := true;
      tipo_final := 'gold_coins';
      qtd_final := coalesce(pr.devolve_repetido, 2500000);
      motivo := motivo || ' (' || coalesce(nome_outfit, pr.outfit) || ' repetido)';
    else
      insert into public.perfil_outfits (perfil_id, outfit, tem_outfit, addons, motivo)
        values (eu, pr.outfit, true, 0, motivo)
        on conflict (perfil_id, outfit) do update set tem_outfit = true, ganho_em = now();
    end if;
  elsif pr.tipo = 'item' then
    insert into public.inventario (perfil_id, item, quantidade)
      values (eu, pr.item, pr.quantidade)
      on conflict (perfil_id, item) do update
        set quantidade = public.inventario.quantidade + excluded.quantidade, atualizado_em = now()
      returning quantidade into tem_item;
  end if;

  if tipo_final in ('gold_coins', 'rubini_coins') then
    if tipo_final = 'gold_coins' then update public.perfis set gold_coins = gold_coins + qtd_final where id = eu;
    else update public.perfis set rubini_coins = rubini_coins + qtd_final where id = eu; end if;
    insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (eu, tipo_final, qtd_final, motivo);
  end if;

  insert into public.bau_aberturas (perfil_id, bau_id, tipo, quantidade, outfit, addon, repetido)
    values (eu, 'twitch', case when pr.tipo = 'item' then pr.item else pr.tipo end, qtd_final, pr.outfit, pr.addon, repetido);

  select gold_coins, points, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object(
    'bau', 'twitch', 'tipo', pr.tipo, 'quantidade', qtd_final, 'moeda', tipo_final,
    'outfit', pr.outfit, 'outfit_nome', nome_outfit, 'addon', pr.addon, 'sexo', pr.sexo, 'repetido', repetido,
    'item', pr.item, 'item_nome', pr.item_nome, 'item_tem', tem_item,
    'baus', q_bau - 1, 'chaves', q_chave - 1,
    'gold_coins', pf.gold_coins, 'points', pf.points, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.abrir_bau_twitch() from public, anon;
grant execute on function public.abrir_bau_twitch() to authenticated;

notify pgrst, 'reload schema';

-- Conferência: tem que dar 100 (%) e 16 prêmios
select sum(chance) / 100.0 as chance_total_pct, count(*) as premios from public.bau_twitch_premios;
