-- ATENÇÃO (08/12/2026): os prêmios do Baú Diário foram trocados em baus-premios-novos.sql. Se rodar este arquivo de novo, rode baus-premios-novos.sql depois.
-- ATENÇÃO (07/12/2026): o Baú Diário NÃO usa mais chave: abre com 3 horas de live no dia (baus-por-horas.sql).
--   Os prêmios continuam vindo da tabela bau_diario_premios daqui. Se rodar este arquivo de novo, rode
--   inventario-outfits.sql e baus-por-horas.sql depois.
-- ATENÇÃO (07/12/2026): as funções de abrir baú deste arquivo foram trocadas em inventario-outfits.sql
-- (outfit e addon viram item do Inventário). Se rodar este arquivo de novo, rode inventario-outfits.sql depois.
-- =====================================================================
-- bnhsz.com.br: BAÚ DIÁRIO (abrir com a chave que vem todo dia) — pode rodar mais de uma vez sem problema.
-- Precisa ter rodado antes: baus.sql (inventario), outfit.sql (outfits) e baus-loja.sql (bau_aberturas).
-- Regras (pedido do BNH em 01/12/2026):
--   * abrir gasta 1 Chave do Baú Diário (não precisa de baú: o Baú Diário é de todo mundo)
--   * 7 outfits Retro (male e female juntos) com 1% cada; outfit repetido devolve Cash
--   * baús e chaves da loja vão direto pra página Baús (inventario)
-- Pra mudar uma chance ou valor depois, é só mudar a tabela bau_diario_premios.
-- =====================================================================

-- 1) Os 7 outfits Retro no Set outfit (ficam trancados até sair no Baú Diário)
insert into public.outfits (id, nome, grupo, ordem) values
  ('retro-knight',   'Retro Knight',   'conquista', 41),
  ('retro-citizen',  'Retro Citizen',  'conquista', 42),
  ('retro-warrior',  'Retro Warrior',  'conquista', 43),
  ('retro-summoner', 'Retro Summoner', 'conquista', 44),
  ('retro-hunter',   'Retro Hunter',   'conquista', 45),
  ('retro-mage',     'Retro Mage',     'conquista', 46),
  ('retro-nobleman', 'Retro Nobleman', 'conquista', 47)
on conflict (id) do update set nome = excluded.nome, grupo = excluded.grupo, ordem = excluded.ordem;

-- 2) Prêmios do Baú Diário. chance em décimos de por cento (10 = 1%, 5 = 0,5%). Tem que somar 1000.
create table if not exists public.bau_diario_premios (
  ordem integer primary key,
  tipo text not null check (tipo in ('gold_coins', 'points', 'rubini_coins', 'outfit', 'item')),
  quantidade bigint not null default 0,
  outfit text,            -- só pra outfit
  item text,              -- só pra item (ex.: bau-ouro, chave-diamante)
  item_nome text,
  chance integer not null check (chance > 0)
);
alter table public.bau_diario_premios enable row level security;
revoke insert, update, delete on public.bau_diario_premios from anon, authenticated;
grant select on public.bau_diario_premios to anon, authenticated;
drop policy if exists "Ver os premios do bau diario" on public.bau_diario_premios;
create policy "Ver os premios do bau diario" on public.bau_diario_premios for select to anon, authenticated using (true);

delete from public.bau_diario_premios;
insert into public.bau_diario_premios (ordem, tipo, quantidade, outfit, item, item_nome, chance) values
  -- Points (45%)
  ( 1, 'points',        30, null, null, null, 250),
  ( 2, 'points',        60, null, null, null, 150),
  ( 3, 'points',       150, null, null, null,  40),
  ( 4, 'points',       300, null, null, null,  10),
  -- Cash (42%)
  ( 5, 'gold_coins',  15000, null, null, null, 220),
  ( 6, 'gold_coins',  30000, null, null, null, 130),
  ( 7, 'gold_coins',  80000, null, null, null,  50),
  ( 8, 'gold_coins', 200000, null, null, null,  20),
  -- Rubini Coins (1,5%)
  ( 9, 'rubini_coins',   1, null, null, null,  10),
  (10, 'rubini_coins',   2, null, null, null,   5),
  -- Baús (1,5%) e chaves (3%) da loja
  (11, 'item', 1, null, 'bau-diamante',   'Baú de Diamante',   5),
  (12, 'item', 1, null, 'bau-platina',    'Baú de Platina',    5),
  (13, 'item', 1, null, 'bau-ouro',       'Baú de Ouro',       5),
  (14, 'item', 1, null, 'chave-diamante', 'Chave de Diamante', 10),
  (15, 'item', 1, null, 'chave-platina',  'Chave de Platina',  10),
  (16, 'item', 1, null, 'chave-ouro',     'Chave de Ouro',     10),
  -- Outfits Retro (7%, 1% cada)
  (17, 'outfit', 0, 'retro-knight',   null, null, 10),
  (18, 'outfit', 0, 'retro-citizen',  null, null, 10),
  (19, 'outfit', 0, 'retro-warrior',  null, null, 10),
  (20, 'outfit', 0, 'retro-summoner', null, null, 10),
  (21, 'outfit', 0, 'retro-hunter',   null, null, 10),
  (22, 'outfit', 0, 'retro-mage',     null, null, 10),
  (23, 'outfit', 0, 'retro-nobleman', null, null, 10);

-- Cash que volta quando sai um outfit Retro que a pessoa já tem
create table if not exists public.bau_diario_config (
  id integer primary key default 1 check (id = 1),
  devolve_repetido bigint not null default 150000
);
insert into public.bau_diario_config (id, devolve_repetido) values (1, 150000)
  on conflict (id) do update set devolve_repetido = excluded.devolve_repetido;
alter table public.bau_diario_config enable row level security;
revoke insert, update, delete on public.bau_diario_config from anon, authenticated;
grant select on public.bau_diario_config to anon, authenticated;
drop policy if exists "Ver config do bau diario" on public.bau_diario_config;
create policy "Ver config do bau diario" on public.bau_diario_config for select to anon, authenticated using (true);

-- 3) Abrir o Baú Diário: gasta 1 chave e sorteia o prêmio (nome único pra não bater com abrir_bau / abrir_presente)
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
  pf record;
  nome_outfit text;
  motivo text := 'Abriu o Baú Diário';
begin
  if eu is null then raise exception 'Entre com a Twitch primeiro'; end if;

  select quantidade into q_chave from public.inventario where perfil_id = eu and item = 'chave-diario' for update;
  if coalesce(q_chave, 0) < 1 then raise exception 'Você não tem a chave desse baú'; end if;
  update public.inventario set quantidade = quantidade - 1, atualizado_em = now()
    where perfil_id = eu and item = 'chave-diario';

  -- sorteio de 1 a 1000 feito aqui no servidor
  sorteio := 1 + floor(random() * 1000)::integer;
  for pr in select * from public.bau_diario_premios order by ordem loop
    acumulado := acumulado + pr.chance;
    exit when sorteio <= acumulado;
  end loop;

  tipo_final := pr.tipo;
  qtd_final := pr.quantidade;

  if pr.tipo = 'outfit' then
    select o.nome into nome_outfit from public.outfits o where o.id = pr.outfit;
    if exists (select 1 from public.perfil_outfits where perfil_id = eu and outfit = pr.outfit and tem_outfit) then
      repetido := true;
      tipo_final := 'gold_coins';
      select devolve_repetido into qtd_final from public.bau_diario_config where id = 1;
      qtd_final := coalesce(qtd_final, 150000);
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

  if tipo_final in ('gold_coins', 'points', 'rubini_coins') then
    if tipo_final = 'gold_coins' then update public.perfis set gold_coins = gold_coins + qtd_final where id = eu;
    elsif tipo_final = 'points' then update public.perfis set points = points + qtd_final where id = eu;
    else update public.perfis set rubini_coins = rubini_coins + qtd_final where id = eu; end if;
    insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (eu, tipo_final, qtd_final, motivo);
  end if;

  insert into public.bau_aberturas (perfil_id, bau_id, tipo, quantidade, outfit, addon, repetido)
    values (eu, 'diario', case when pr.tipo = 'item' then pr.item else pr.tipo end, qtd_final, pr.outfit, null, repetido);

  select gold_coins, points, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object(
    'bau', 'diario', 'tipo', pr.tipo, 'quantidade', qtd_final, 'moeda', tipo_final,
    'outfit', pr.outfit, 'outfit_nome', nome_outfit, 'repetido', repetido,
    'item', pr.item, 'item_nome', pr.item_nome, 'item_tem', tem_item,
    'chaves', q_chave - 1,
    'gold_coins', pf.gold_coins, 'points', pf.points, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.abrir_bau_diario() from public, anon;
grant execute on function public.abrir_bau_diario() to authenticated;

notify pgrst, 'reload schema';

-- Conferência: tem que dar 100 (%) e 23 prêmios
select sum(chance) / 10.0 as chance_total_pct, count(*) as premios from public.bau_diario_premios;
