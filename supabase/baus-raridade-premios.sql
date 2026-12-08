-- =====================================================================
-- PRÊMIOS DOS BAÚS DE RARIDADE (08/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: baus-raridade.sql, baus-premios-novos.sql e auras.sql.
--
-- O que muda:
--  * Baú Comum, Incomum, Raro, Épico, Lendário e Mítico passam a ABRIR (gasta 1 baú + 1 chave da mesma cor).
--  * 6 auras novas, uma por baú (aura-comum ... aura-mitico), cada vez mais impressionante.
--  * Prêmios pedidos pelo BNH (boosts, auras, baús/chaves da loja, addons Warrior/Assassin,
--    Ferumbras Hat e Golden Outfit Full). O resto das chances é Points, Cash e Rubini Coins:
--    os valores são os do baú de onde cada um sai, x2 no mais comum e x4 no mais raro
--      Comum = Diário x2, Incomum = Diário x4, Raro = Semanal x2, Épico = Semanal x4,
--      Lendário = Mensal x2, Mítico = Mensal x4 (Semanal = Diário x7, Mensal = Diário x30).
--  * 08/12 03:37 (pedido do BNH): aura, baú da loja, chave da loja e cada boost = 5% cada.
--    Os 9% a mais saíram do menor prêmio de Points e de Cash de cada baú.
--  * Boosts, auras, addons e pacotes vão pro INVENTÁRIO (igual aos outros baús).
-- =====================================================================

-- 1) As 6 auras novas
insert into public.auras (id, nome, ordem) values
  ('comum',    'Aura de Prata',    11),
  ('incomum',  'Aura Esmeralda',   12),
  ('raro',     'Aura Safira',      13),
  ('epico',    'Aura Arcana',      14),
  ('lendario', 'Aura Celestial',   15),
  ('mitico',   'Aura Mítica',      16)
on conflict (id) do update set nome = excluded.nome, ordem = excluded.ordem;

-- 2) Tabela de prêmios dos Baús de Raridade
create table if not exists public.bau_raridade_premios (
  bau text not null check (bau in ('comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico')),
  ordem integer not null,
  tipo text not null check (tipo in ('gold_coins', 'points', 'rubini_coins', 'addon', 'item')),
  quantidade bigint not null default 0,
  outfit text,
  addon integer,
  sexo text,
  item text,
  item_nome text,
  chance integer not null check (chance > 0),     -- em DÉCIMOS de por cento (10 = 1%, 5 = 0,5%)
  primary key (bau, ordem)
);
alter table public.bau_raridade_premios enable row level security;
revoke insert, update, delete on public.bau_raridade_premios from anon, authenticated;
grant select on public.bau_raridade_premios to anon, authenticated;
drop policy if exists "Ver os premios dos baus de raridade" on public.bau_raridade_premios;
create policy "Ver os premios dos baus de raridade" on public.bau_raridade_premios
  for select to anon, authenticated using (true);

-- 3) Os prêmios. Cada baú tem que somar 1000 (= 100%).
delete from public.bau_raridade_premios;
insert into public.bau_raridade_premios (bau, ordem, tipo, quantidade, outfit, addon, sexo, item, item_nome, chance) values
  -- BAÚ COMUM (Diário x2)
  ('comum',  1, 'points',            60, null, null, null, null, null, 250),
  ('comum',  2, 'points',           120, null, null, null, null, null,  90),
  ('comum',  3, 'points',           300, null, null, null, null, null,  25),
  ('comum',  4, 'gold_coins',     30000, null, null, null, null, null, 250),
  ('comum',  5, 'gold_coins',     60000, null, null, null, null, null,  80),
  ('comum',  6, 'gold_coins',    160000, null, null, null, null, null,  30),
  ('comum',  7, 'gold_coins',    400000, null, null, null, null, null,  10),
  ('comum',  8, 'rubini_coins',       2, null, null, null, null, null,  10),
  ('comum',  9, 'rubini_coins',       4, null, null, null, null, null,   5),
  ('comum', 10, 'item', 1, null, null, null, 'boost-exp-50-1h',  'Boost +50% EXP (1 hora)',  50),
  ('comum', 11, 'item', 1, null, null, null, 'boost-cash-50-1h', 'Boost +50% Cash (1 hora)', 50),
  ('comum', 12, 'item', 1, null, null, null, 'bau-ouro',         'Baú de Ouro',              50),
  ('comum', 13, 'item', 1, null, null, null, 'chave-ouro',       'Chave de Ouro',            50),
  ('comum', 14, 'item', 1, null, null, null, 'aura-comum',       'Aura de Prata',            50),
  -- BAÚ INCOMUM (Diário x4)
  ('incomum',  1, 'points',           120, null, null, null, null, null, 250),
  ('incomum',  2, 'points',           240, null, null, null, null, null,  90),
  ('incomum',  3, 'points',           600, null, null, null, null, null,  25),
  ('incomum',  4, 'gold_coins',     60000, null, null, null, null, null, 250),
  ('incomum',  5, 'gold_coins',    120000, null, null, null, null, null,  80),
  ('incomum',  6, 'gold_coins',    320000, null, null, null, null, null,  30),
  ('incomum',  7, 'gold_coins',    800000, null, null, null, null, null,  10),
  ('incomum',  8, 'rubini_coins',       4, null, null, null, null, null,  10),
  ('incomum',  9, 'rubini_coins',       8, null, null, null, null, null,   5),
  ('incomum', 10, 'item', 1, null, null, null, 'boost-exp-50-1h',  'Boost +50% EXP (1 hora)',  50),
  ('incomum', 11, 'item', 1, null, null, null, 'boost-cash-50-1h', 'Boost +50% Cash (1 hora)', 50),
  ('incomum', 12, 'item', 1, null, null, null, 'bau-ouro',         'Baú de Ouro',              50),
  ('incomum', 13, 'item', 1, null, null, null, 'chave-ouro',       'Chave de Ouro',            50),
  ('incomum', 14, 'item', 1, null, null, null, 'aura-incomum',     'Aura Esmeralda',           50),
  -- BAÚ RARO (Semanal x2)
  ('raro',  1, 'points',            420, null, null, null, null, null, 230),
  ('raro',  2, 'points',            840, null, null, null, null, null,  90),
  ('raro',  3, 'points',           2100, null, null, null, null, null,  25),
  ('raro',  4, 'gold_coins',     210000, null, null, null, null, null, 230),
  ('raro',  5, 'gold_coins',     420000, null, null, null, null, null,  80),
  ('raro',  6, 'gold_coins',    1120000, null, null, null, null, null,  30),
  ('raro',  7, 'gold_coins',    2800000, null, null, null, null, null,  10),
  ('raro',  8, 'rubini_coins',       14, null, null, null, null, null,  10),
  ('raro',  9, 'rubini_coins',       28, null, null, null, null, null,   5),
  ('raro', 10, 'item', 1, null, null, null, 'boost-exp-50-3h',  'Boost +50% EXP (3 horas)',  50),
  ('raro', 11, 'item', 1, null, null, null, 'boost-cash-50-3h', 'Boost +50% Cash (3 horas)', 50),
  ('raro', 12, 'item', 1, null, null, null, 'bau-platina',      'Baú de Platina',            50),
  ('raro', 13, 'item', 1, null, null, null, 'chave-platina',    'Chave de Platina',          50),
  ('raro', 14, 'addon', 1, 'warrior',  1, null, null, null, 10),
  ('raro', 15, 'addon', 1, 'warrior',  2, null, null, null, 10),
  ('raro', 16, 'addon', 1, 'assassin', 1, null, null, null, 10),
  ('raro', 17, 'addon', 1, 'assassin', 2, null, null, null, 10),
  ('raro', 18, 'item', 1, null, null, null, 'aura-raro',        'Aura Safira',               50),
  -- BAÚ ÉPICO (Semanal x4)
  ('epico',  1, 'points',            840, null, null, null, null, null, 210),
  ('epico',  2, 'points',           1680, null, null, null, null, null,  90),
  ('epico',  3, 'points',           4200, null, null, null, null, null,  25),
  ('epico',  4, 'gold_coins',     420000, null, null, null, null, null, 210),
  ('epico',  5, 'gold_coins',     840000, null, null, null, null, null,  80),
  ('epico',  6, 'gold_coins',    2240000, null, null, null, null, null,  30),
  ('epico',  7, 'gold_coins',    5600000, null, null, null, null, null,  10),
  ('epico',  8, 'rubini_coins',       28, null, null, null, null, null,  10),
  ('epico',  9, 'rubini_coins',       56, null, null, null, null, null,   5),
  ('epico', 10, 'item', 1, null, null, null, 'boost-exp-100-1h',  'Boost +100% EXP (1 hora)',  50),
  ('epico', 11, 'item', 1, null, null, null, 'boost-cash-100-1h', 'Boost +100% Cash (1 hora)', 50),
  ('epico', 12, 'item', 1, null, null, null, 'bau-platina',       'Baú de Platina',            50),
  ('epico', 13, 'item', 1, null, null, null, 'chave-platina',     'Chave de Platina',          50),
  ('epico', 14, 'addon', 1, 'warrior',  1, null, null, null, 20),
  ('epico', 15, 'addon', 1, 'warrior',  2, null, null, null, 20),
  ('epico', 16, 'addon', 1, 'assassin', 1, null, null, null, 20),
  ('epico', 17, 'addon', 1, 'assassin', 2, null, null, null, 20),
  ('epico', 18, 'item', 1, null, null, null, 'aura-epico',        'Aura Arcana',               50),
  -- BAÚ LENDÁRIO (Mensal x2)
  ('lendario',  1, 'points',           1800, null, null, null, null, null, 245),
  ('lendario',  2, 'points',           3600, null, null, null, null, null,  90),
  ('lendario',  3, 'points',           9000, null, null, null, null, null,  25),
  ('lendario',  4, 'gold_coins',     900000, null, null, null, null, null, 240),
  ('lendario',  5, 'gold_coins',    1800000, null, null, null, null, null,  80),
  ('lendario',  6, 'gold_coins',    4800000, null, null, null, null, null,  30),
  ('lendario',  7, 'gold_coins',   12000000, null, null, null, null, null,  10),
  ('lendario',  8, 'rubini_coins',       60, null, null, null, null, null,  10),
  ('lendario',  9, 'rubini_coins',      120, null, null, null, null, null,   5),
  ('lendario', 10, 'item', 1, null, null, null, 'boost-exp-100-3h',     'Boost +100% EXP (3 horas)',  50),
  ('lendario', 11, 'item', 1, null, null, null, 'boost-cash-100-3h',    'Boost +100% Cash (3 horas)', 50),
  ('lendario', 12, 'item', 1, null, null, null, 'bau-diamante',         'Baú de Diamante',            50),
  ('lendario', 13, 'item', 1, null, null, null, 'chave-diamante',       'Chave de Diamante',          50),
  ('lendario', 14, 'item', 1, null, null, null, 'full-golden',          'Golden Outfit Full',         10),
  ('lendario', 15, 'item', 1, null, null, null, 'pacote-ferumbras-hat', 'Ferumbras Hat',               5),
  ('lendario', 16, 'item', 1, null, null, null, 'aura-lendario',        'Aura Celestial',             50),
  -- BAÚ MÍTICO (Mensal x4)
  ('mitico',  1, 'points',           3600, null, null, null, null, null, 235),
  ('mitico',  2, 'points',           7200, null, null, null, null, null,  90),
  ('mitico',  3, 'points',          18000, null, null, null, null, null,  25),
  ('mitico',  4, 'gold_coins',    1800000, null, null, null, null, null, 235),
  ('mitico',  5, 'gold_coins',    3600000, null, null, null, null, null,  80),
  ('mitico',  6, 'gold_coins',    9600000, null, null, null, null, null,  30),
  ('mitico',  7, 'gold_coins',   24000000, null, null, null, null, null,  10),
  ('mitico',  8, 'rubini_coins',      120, null, null, null, null, null,  10),
  ('mitico',  9, 'rubini_coins',      240, null, null, null, null, null,   5),
  ('mitico', 10, 'item', 1, null, null, null, 'boost-exp-100-3h',     'Boost +100% EXP (3 horas)',  50),
  ('mitico', 11, 'item', 1, null, null, null, 'boost-cash-100-3h',    'Boost +100% Cash (3 horas)', 50),
  ('mitico', 12, 'item', 1, null, null, null, 'bau-diamante',         'Baú de Diamante',            50),
  ('mitico', 13, 'item', 1, null, null, null, 'chave-diamante',       'Chave de Diamante',          50),
  ('mitico', 14, 'item', 1, null, null, null, 'full-golden',          'Golden Outfit Full',         20),
  ('mitico', 15, 'item', 1, null, null, null, 'pacote-ferumbras-hat', 'Ferumbras Hat',              10),
  ('mitico', 16, 'item', 1, null, null, null, 'aura-mitico',          'Aura Mítica',                50);

-- 4) Abrir um Baú de Raridade: gasta 1 baú + 1 chave da mesma cor e sorteia o prêmio
create or replace function public.abrir_bau_raridade(p_bau text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  nomes constant jsonb := '{"comum":"Baú Comum","incomum":"Baú Incomum","raro":"Baú Raro","epico":"Baú Épico","lendario":"Baú Lendário","mitico":"Baú Mítico"}';
  v_nome text;
  q_bau integer;
  q_chave integer;
  pr public.bau_raridade_premios;
  sorteio integer;
  acumulado integer := 0;
  achou boolean := false;
  tipo_final text;
  qtd_final bigint;
  tem_item integer;
  item_novo text;
  tem_inv integer;
  repetido boolean := false;
  pf record;
  nome_outfit text;
  motivo text;
begin
  if eu is null then raise exception 'Entre com a Twitch primeiro'; end if;
  v_nome := nomes ->> p_bau;
  if v_nome is null then raise exception 'Baú não encontrado'; end if;
  if not exists (select 1 from public.bau_raridade_premios where bau = p_bau) then
    raise exception 'Os prêmios desse baú ainda não foram cadastrados';
  end if;

  select quantidade into q_bau from public.inventario where perfil_id = eu and item = 'bau-' || p_bau for update;
  select quantidade into q_chave from public.inventario where perfil_id = eu and item = 'chave-' || p_bau for update;
  if coalesce(q_bau, 0) < 1 then raise exception 'Você não tem esse baú'; end if;
  if coalesce(q_chave, 0) < 1 then raise exception 'Você não tem a chave desse baú'; end if;
  update public.inventario set quantidade = quantidade - 1, atualizado_em = now()
    where perfil_id = eu and item in ('bau-' || p_bau, 'chave-' || p_bau);
  delete from public.inventario where perfil_id = eu and item in ('bau-' || p_bau, 'chave-' || p_bau) and quantidade <= 0;

  -- sorteio de 1 a 1000 feito aqui no servidor
  sorteio := 1 + floor(random() * 1000)::integer;
  for pr in select * from public.bau_raridade_premios where bau = p_bau order by ordem loop
    achou := true;
    acumulado := acumulado + pr.chance;
    exit when sorteio <= acumulado;
  end loop;

  tipo_final := pr.tipo;
  qtd_final := pr.quantidade;
  motivo := 'Abriu o ' || v_nome;

  if pr.tipo = 'addon' then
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
    values (eu, p_bau, case when pr.tipo = 'item' then pr.item else pr.tipo end,
            case when pr.tipo = 'addon' then 0 else qtd_final end, pr.outfit, pr.addon, false);

  select gold_coins, points, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object(
    'bau', p_bau, 'tipo', pr.tipo, 'quantidade', qtd_final, 'moeda', tipo_final,
    'outfit', pr.outfit, 'outfit_nome', nome_outfit, 'addon', pr.addon, 'sexo', pr.sexo, 'repetido', repetido,
    'item', pr.item, 'item_nome', pr.item_nome, 'item_tem', tem_item,
    'inventario', item_novo is not null, 'item_inv', item_novo, 'item_inv_tem', tem_inv,
    'gold_coins', pf.gold_coins, 'points', pf.points, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.abrir_bau_raridade(text) from public, anon;
grant execute on function public.abrir_bau_raridade(text) to authenticated;

notify pgrst, 'reload schema';

-- Conferência: as 6 linhas têm que dar 1000
select bau, sum(chance) as soma_tem_que_dar_1000 from public.bau_raridade_premios group by bau order by bau;
