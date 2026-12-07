-- ATENÇÃO (07/12/2026): as funções de abrir baú deste arquivo foram trocadas em inventario-outfits.sql
-- (outfit e addon viram item do Inventário). Se rodar este arquivo de novo, rode inventario-outfits.sql depois.
-- =====================================================================
-- bnhsz.com.br: BAÚS DA LOJA (comprar baú/chave e abrir) — pode rodar mais de uma vez sem problema.
-- Precisa ter rodado antes: baus.sql (tabela inventario) e outfit.sql (outfits e addons).
-- Preços e prêmios aprovados pelo BNH em 01/12/2026:
--   * baú e chave compram com Cash (07/12/2026: chaves de Platina e Diamante também em Cash, 320.000 e 640.000)
--   * ao abrir: gasta 1 baú + 1 chave da mesma cor e sorteia 1 prêmio
--   * addon: libera o addon E o outfit (mesmo pra quem não é sub)
--   * addon repetido: devolve o preço do baú + chave em Cash
--   * Addon 2 Summoner só vale no MALE e Addon 2 Mage só no FEMALE (o Ferumbras' Hat do Mage male /
--     Summoner female só sai no Baú da Twitch). Pedido do BNH em 01/12/2026.
-- Pra mudar um número depois, é só mudar nas tabelas loja_baus e bau_premios.
-- =====================================================================

-- 0) Addon de um sexo só (igual ao bau-twitch.sql): 1/2 = vale nos dois sexos, 4/8 = addon 1/2 só male, 16/32 = só female
alter table public.perfil_outfits drop constraint if exists perfil_outfits_addons_check;
alter table public.perfil_outfits add constraint perfil_outfits_addons_check check (addons between 0 and 63);
create or replace function public.addons_do_sexo(p_addons integer, p_sexo text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select (coalesce(p_addons, 0) & 3) | ((coalesce(p_addons, 0) >> (case when p_sexo = 'female' then 4 else 2 end)) & 3);
$$;
-- Conserto de quem já ganhou nos baús da loja: Addon 2 Summoner vira só male e Addon 2 Mage vira só female
update public.perfil_outfits set addons = (addons & ~2) | 8  where outfit = 'summoner' and addons & 2 <> 0;
update public.perfil_outfits set addons = (addons & ~2) | 32 where outfit = 'mage'     and addons & 2 <> 0;

-- 1) Os 8 baús, com preço do baú e da chave
create table if not exists public.loja_baus (
  id text primary key,
  nome text not null,
  ordem integer not null default 0,
  preco_bau bigint not null check (preco_bau > 0),          -- sempre em Cash
  preco_chave bigint not null check (preco_chave > 0),
  moeda_chave text not null check (moeda_chave in ('gold_coins', 'points')),
  devolve_repetido bigint not null check (devolve_repetido > 0),  -- Cash que volta se o addon for repetido
  ativo boolean not null default true
);
insert into public.loja_baus (id, nome, ordem, preco_bau, preco_chave, moeda_chave, devolve_repetido, ativo) values
  ('madeira',  'Baú de Madeira',     1,   15000,   5000, 'gold_coins',   20000, true),
  ('pedra',    'Baú de Pedra',       2,   30000,  10000, 'gold_coins',   40000, true),
  ('bronze',   'Baú de Bronze',      3,   60000,  20000, 'gold_coins',   80000, true),
  ('ferro',    'Baú de Ferro',       4,  120000,  40000, 'gold_coins',  160000, true),
  ('prata',    'Baú de Prata',       5,  240000,  80000, 'gold_coins',  320000, true),
  ('ouro',     'Baú de Ouro',        6,  480000, 160000, 'gold_coins',  640000, true),
  ('platina',  'Baú de Platina',     7,  700000, 320000, 'gold_coins', 1020000, true),
  ('diamante', 'Baú de Diamante',    8, 1200000, 640000, 'gold_coins', 1840000, true)
on conflict (id) do update set
  nome = excluded.nome, ordem = excluded.ordem, preco_bau = excluded.preco_bau, preco_chave = excluded.preco_chave,
  moeda_chave = excluded.moeda_chave, devolve_repetido = excluded.devolve_repetido, ativo = excluded.ativo;
alter table public.loja_baus enable row level security;
revoke insert, update, delete on public.loja_baus from anon, authenticated;
grant select on public.loja_baus to anon, authenticated;
drop policy if exists "Ver os baus" on public.loja_baus;
create policy "Ver os baus" on public.loja_baus for select to anon, authenticated using (ativo);

-- 07/12/2026: Barbarian/Beggar e Shaman/Warrior trocaram de baú e Jester saiu do Diamante (só nos drops do chat).
-- 2) Prêmios de cada baú. chance em décimos de por cento (455 = 45,5%). Cada baú soma 1000.
create table if not exists public.bau_premios (
  bau_id text not null references public.loja_baus(id) on delete cascade,
  ordem integer not null,
  tipo text not null check (tipo in ('gold_coins', 'points', 'rubini_coins', 'addon')),
  quantidade bigint not null default 0,
  outfit text,                       -- só pra addon
  addon integer,                     -- 1 ou 2, só pra addon
  chance integer not null check (chance > 0),
  primary key (bau_id, ordem)
);
alter table public.bau_premios enable row level security;
revoke insert, update, delete on public.bau_premios from anon, authenticated;
grant select on public.bau_premios to anon, authenticated;
drop policy if exists "Ver os premios dos baus" on public.bau_premios;
create policy "Ver os premios dos baus" on public.bau_premios for select to anon, authenticated using (true);

delete from public.bau_premios;
insert into public.bau_premios (bau_id, ordem, tipo, quantidade, outfit, addon, chance)
select b.id, p.ordem, p.tipo, p.qtd, p.outfit, p.addon, p.chance
from (values
  -- bau,       cash pequeno, cash médio, points, cash grande, rubini, outfit A, outfit B, outfit C
  ('madeira',      8000,   15000,  20,   40000,  2, 'citizen',   'nobleman',  null),
  ('pedra',       16000,   30000,  30,   80000,  3, 'knight',    'norseman',  null),
  ('bronze',      32000,   60000,  50,  160000,  5, 'hunter',    'oriental',  null),
  ('ferro',       64000,  120000,  80,  320000,  8, 'beggar',    'druid',     null),
  ('prata',      128000,  240000, 120,  640000, 12, 'summoner',  'mage',      null),
  ('ouro',       256000,  480000, 200, 1280000, 20, 'shaman',    'wizard',    null),
  ('platina',    300000,  560000, 300, 1500000, 30, 'barbarian', 'pirate',    null),
  ('diamante',   520000,  980000, 500, 2600000, 50, 'assassin',  'warrior',   null)
) as v(bau, c1, c2, pts, c3, rc, oa, ob, oc)
join public.loja_baus b on b.id = v.bau
cross join lateral (values
  (1, 'gold_coins',   v.c1::bigint,  null::text, null::integer, case when v.oc is null then 455 else 435 end),
  (2, 'gold_coins',   v.c2::bigint,  null, null, 250),
  (3, 'points',       v.pts::bigint, null, null, 150),
  (4, 'gold_coins',   v.c3::bigint,  null, null, 100),
  (5, 'rubini_coins', v.rc::bigint,  null, null, 5),
  (6, 'addon', 0, v.oa, 1, 10),
  (7, 'addon', 0, v.oa, 2, 10),
  (8, 'addon', 0, v.ob, 1, 10),
  (9, 'addon', 0, v.ob, 2, 10),
  (10, 'addon', 0, v.oc, 1, 10),
  (11, 'addon', 0, v.oc, 2, 10)
) as p(ordem, tipo, qtd, outfit, addon, chance)
where p.tipo <> 'addon' or p.outfit is not null;

-- 3) Histórico de baús abertos
create table if not exists public.bau_aberturas (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  bau_id text not null,
  tipo text not null,
  quantidade bigint not null default 0,
  outfit text,
  addon integer,
  repetido boolean not null default false,
  aberto_em timestamptz not null default now()
);
alter table public.bau_aberturas enable row level security;
revoke all on public.bau_aberturas from anon;
revoke insert, update, delete on public.bau_aberturas from authenticated;
grant select on public.bau_aberturas to authenticated;
drop policy if exists "Ver os proprios baus abertos" on public.bau_aberturas;
create policy "Ver os proprios baus abertos" on public.bau_aberturas
  for select to authenticated using (perfil_id = (select auth.uid()) or (select public.sou_admin()));

-- 4) Comprar baú ou chave (quantidade de 1 a 100)
create or replace function public.comprar_bau(p_bau text, p_item text, p_qtd integer default 1)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  b public.loja_baus;
  pf record;
  moeda text;
  preco bigint;
  total bigint;
  tem integer;
begin
  if eu is null then raise exception 'Entre com a Twitch primeiro'; end if;
  if p_item not in ('bau', 'chave') then raise exception 'Item inválido'; end if;
  p_qtd := coalesce(p_qtd, 1);
  if p_qtd < 1 or p_qtd > 100 then raise exception 'Quantidade inválida'; end if;
  select * into b from public.loja_baus where id = p_bau and ativo;
  if b.id is null then raise exception 'Esse baú não está à venda'; end if;

  if p_item = 'bau' then moeda := 'gold_coins'; preco := b.preco_bau;
  else moeda := b.moeda_chave; preco := b.preco_chave; end if;
  total := preco * p_qtd;

  select gold_coins, points, rubini_coins into pf from public.perfis where id = eu for update;
  if not found then raise exception 'Conta não encontrada'; end if;
  if moeda = 'gold_coins' then
    if pf.gold_coins < total then raise exception 'Cash insuficiente'; end if;
    update public.perfis set gold_coins = gold_coins - total where id = eu;
  else
    if pf.points < total then raise exception 'Points insuficientes'; end if;
    update public.perfis set points = points - total where id = eu;
  end if;

  insert into public.extrato (perfil_id, moeda, quantidade, motivo)
    values (eu, moeda, -total, 'Loja: ' || p_qtd || 'x ' ||
            case when p_item = 'bau' then b.nome else replace(b.nome, 'Baú', 'Chave') end);

  insert into public.inventario (perfil_id, item, quantidade)
    values (eu, p_item || '-' || b.id, p_qtd)
    on conflict (perfil_id, item) do update
      set quantidade = public.inventario.quantidade + excluded.quantidade, atualizado_em = now()
    returning quantidade into tem;

  select gold_coins, points, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object('item', p_item || '-' || b.id, 'tem', tem,
    'gold_coins', pf.gold_coins, 'points', pf.points, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.comprar_bau(text, text, integer) from public, anon;
grant execute on function public.comprar_bau(text, text, integer) to authenticated;

-- 5) Abrir um baú: gasta 1 baú + 1 chave e sorteia o prêmio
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
  ja integer;
  sexo_addon text;
  bit integer;
  repetido boolean := false;
  tipo_final text;
  qtd_final bigint;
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

  -- sorteio de 1 a 1000 feito aqui no servidor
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
    select addons into ja from public.perfil_outfits where perfil_id = eu and outfit = pr.outfit;
    -- Addon 2 Summoner só male e Addon 2 Mage só female (o chapéu do outro sexo é do Baú da Twitch)
    sexo_addon := case when pr.addon = 2 and pr.outfit = 'summoner' then 'male' when pr.addon = 2 and pr.outfit = 'mage' then 'female' end;
    bit := case sexo_addon when 'male' then pr.addon << 2 when 'female' then pr.addon << 4 else pr.addon end;
    if public.addons_do_sexo(ja, coalesce(sexo_addon, 'male')) & public.addons_do_sexo(ja, coalesce(sexo_addon, 'female')) & pr.addon <> 0 then
      repetido := true;
      tipo_final := 'gold_coins';
      qtd_final := b.devolve_repetido;
      motivo := motivo || ' (addon ' || pr.addon || ' ' || coalesce(nome_outfit, pr.outfit) || ' repetido)';
    else
      insert into public.perfil_outfits (perfil_id, outfit, tem_outfit, addons, motivo)
        values (eu, pr.outfit, true, bit, motivo)
        on conflict (perfil_id, outfit) do update
          set tem_outfit = true, addons = public.perfil_outfits.addons | excluded.addons, ganho_em = now();
    end if;
  end if;

  if tipo_final in ('gold_coins', 'points', 'rubini_coins') then
    if tipo_final = 'gold_coins' then update public.perfis set gold_coins = gold_coins + qtd_final where id = eu;
    elsif tipo_final = 'points' then update public.perfis set points = points + qtd_final where id = eu;
    else update public.perfis set rubini_coins = rubini_coins + qtd_final where id = eu; end if;
    insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (eu, tipo_final, qtd_final, motivo);
  end if;

  insert into public.bau_aberturas (perfil_id, bau_id, tipo, quantidade, outfit, addon, repetido)
    values (eu, b.id, pr.tipo, qtd_final, pr.outfit, pr.addon, repetido);

  select gold_coins, points, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object(
    'bau', b.id, 'tipo', pr.tipo, 'quantidade', qtd_final, 'moeda', tipo_final,
    'outfit', pr.outfit, 'outfit_nome', nome_outfit, 'addon', pr.addon, 'sexo', sexo_addon, 'repetido', repetido,
    'gold_coins', pf.gold_coins, 'points', pf.points, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.abrir_bau(text) from public, anon;
grant execute on function public.abrir_bau(text) to authenticated;

notify pgrst, 'reload schema';

-- Conferência: cada baú tem que somar 1000 (100%)
select b.nome as bau, sum(p.chance) / 10.0 as chance_total_pct, count(*) as premios
from public.loja_baus b join public.bau_premios p on p.bau_id = b.id
group by b.nome, b.ordem order by b.ordem;
