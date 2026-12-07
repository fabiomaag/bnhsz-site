-- ATENÇÃO (07/12/2026): os prêmios do Semanal/Mensal e as funções abrir_bau_horas e abrir_presente foram trocados
--   em baus-raridade.sql. Se rodar este arquivo de novo, rode baus-raridade.sql depois.
-- =====================================================================
-- Baús por HORAS de live (Diário, Semanal, Mensal) + chaves de Platina/Diamante em Cash
-- + Demon Hunter fora do Set outfit (07/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Não apaga nada de ninguém (saldos, inventário, histórico de baús).
-- Precisa ter rodado antes: assista.sql, recompensas-diarias.sql, baus-loja.sql, bau-diario.sql,
-- inventario-outfits.sql e bonus-outfits.sql.
--
-- O que muda:
--  * Baú Diário: sem chave. Abre 1 vez por dia com 3 horas de live assistidas NAQUELE dia.
--  * Baú Semanal (novo): 1 vez por semana (segunda a domingo) com 30 horas assistidas na semana.
--  * Baú Mensal (novo): 1 vez por mês com 100 horas assistidas no mês.
--  * Os dias, semanas e meses viram à meia-noite de Brasília.
--  * As horas são as MESMAS que o site já conta de 5 em 5 minutos (tabela assistido, que faz o extrato
--    "Live de DD/MM (2h10 assistidos)"). Aqui só anotamos em que dia cada pedaço foi contado.
--  * O presente diário (calendário) não dá mais a Chave do Baú Diário.
--  * Chave de Platina: 320.000 Cash. Chave de Diamante: 640.000 Cash (antes 250 e 500 Points).
--  * Demon Hunter sai do Set outfit (ninguém consegue ganhar ele no site ainda).
-- =====================================================================

-- 1) Chaves de Platina e Diamante passam a custar Cash, seguindo a mesma conta das outras chaves
--    (Madeira 5.000 e cada chave seguinte o dobro: ... Ouro 160.000 -> Platina 320.000 -> Diamante 640.000)
update public.loja_baus set preco_chave = 320000, moeda_chave = 'gold_coins', devolve_repetido = preco_bau + 320000 where id = 'platina';
update public.loja_baus set preco_chave = 640000, moeda_chave = 'gold_coins', devolve_repetido = preco_bau + 640000 where id = 'diamante';

-- 2) Demon Hunter sai do Set outfit: fica trancado (ninguém tem). Quem estava usando volta a aparecer de Citizen.
update public.outfits set grupo = 'conquista' where id = 'demonhunter';

-- 3) Minutos assistidos por DIA (Brasília). Vem do mesmo contador de sempre: toda vez que a tabela assistido
--    ganha minutos (de 5 em 5), o mesmo tanto entra aqui no dia de hoje. Não existe outra contagem.
create table if not exists public.assistido_dia (
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  dia date not null,
  minutos integer not null default 0 check (minutos >= 0),
  primary key (perfil_id, dia)
);
alter table public.assistido_dia enable row level security;
revoke all on public.assistido_dia from anon;
revoke insert, update, delete on public.assistido_dia from authenticated;
grant select on public.assistido_dia to authenticated;
drop policy if exists "Ver os proprios minutos por dia" on public.assistido_dia;
create policy "Ver os proprios minutos por dia" on public.assistido_dia
  for select to authenticated using (perfil_id = (select auth.uid()));

-- primeira vez: traz o que já foi assistido antes (cada live entra no dia em que começou)
do $$
begin
  if not exists (select 1 from public.assistido_dia) then
    insert into public.assistido_dia (perfil_id, dia, minutos)
    select perfil_id, (coalesce(live_inicio, ultimo_aviso, now()) at time zone 'America/Sao_Paulo')::date, sum(minutos)
      from public.assistido where minutos > 0
      group by 1, 2
    on conflict (perfil_id, dia) do nothing;
  end if;
end $$;

create or replace function public.anotar_minutos_do_dia()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare mais integer := new.minutos - case when tg_op = 'UPDATE' then coalesce(old.minutos, 0) else 0 end;
begin
  if mais > 0 then
    insert into public.assistido_dia (perfil_id, dia, minutos)
      values (new.perfil_id, (now() at time zone 'America/Sao_Paulo')::date, mais)
      on conflict (perfil_id, dia) do update set minutos = public.assistido_dia.minutos + excluded.minutos;
  end if;
  return new;
end;
$$;
revoke execute on function public.anotar_minutos_do_dia() from public, anon, authenticated;
drop trigger if exists anotar_minutos_do_dia on public.assistido;
create trigger anotar_minutos_do_dia
  after insert or update of minutos on public.assistido
  for each row execute function public.anotar_minutos_do_dia();

-- 4) Os 3 baús por horas (pra mudar as horas depois: update public.bau_horas set horas = 4 where id = 'diario';)
create table if not exists public.bau_horas (
  id text primary key check (id in ('diario', 'semanal', 'mensal')),
  nome text not null,
  horas integer not null check (horas > 0),
  ordem integer not null default 0
);
insert into public.bau_horas (id, nome, horas, ordem) values
  ('diario',  'Baú Diário',    3, 1),
  ('semanal', 'Baú Semanal',  30, 2),
  ('mensal',  'Baú Mensal',  100, 3)
on conflict (id) do update set nome = excluded.nome, horas = excluded.horas, ordem = excluded.ordem;
alter table public.bau_horas enable row level security;
revoke insert, update, delete on public.bau_horas from anon, authenticated;
grant select on public.bau_horas to anon, authenticated;
drop policy if exists "Ver os baus por horas" on public.bau_horas;
create policy "Ver os baus por horas" on public.bau_horas for select to anon, authenticated using (true);

-- 5) Quem já abriu cada baú em cada dia/semana/mês (histórico fica guardado pra sempre)
create table if not exists public.bau_horas_resgates (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  bau text not null references public.bau_horas(id),
  periodo date not null,                 -- primeiro dia do período (o dia, a segunda-feira ou o dia 1 do mês)
  minutos integer not null default 0,    -- minutos que a pessoa tinha no período quando abriu
  aberto_em timestamptz not null default now(),
  unique (perfil_id, bau, periodo)       -- trava: 1 por período, nem com dois cliques ao mesmo tempo
);
alter table public.bau_horas_resgates enable row level security;
revoke all on public.bau_horas_resgates from anon;
revoke insert, update, delete on public.bau_horas_resgates from authenticated;
grant select on public.bau_horas_resgates to authenticated;
drop policy if exists "Ver os proprios baus por horas" on public.bau_horas_resgates;
create policy "Ver os proprios baus por horas" on public.bau_horas_resgates
  for select to authenticated using (perfil_id = (select auth.uid()));

-- 6) Prêmios do Baú Semanal e do Baú Mensal (o Diário continua usando bau_diario_premios).
--    chance em décimos de por cento (10 = 1%). Cada baú tem que somar 1000.
create table if not exists public.bau_periodo_premios (
  bau text not null check (bau in ('semanal', 'mensal')),
  ordem integer not null,
  tipo text not null check (tipo in ('gold_coins', 'points', 'rubini_coins', 'outfit', 'item')),
  quantidade bigint not null default 0,
  outfit text,
  item text,
  item_nome text,
  chance integer not null check (chance > 0),
  primary key (bau, ordem)
);
alter table public.bau_periodo_premios enable row level security;
revoke insert, update, delete on public.bau_periodo_premios from anon, authenticated;
grant select on public.bau_periodo_premios to anon, authenticated;
drop policy if exists "Ver os premios semanal e mensal" on public.bau_periodo_premios;
create policy "Ver os premios semanal e mensal" on public.bau_periodo_premios for select to anon, authenticated using (true);

delete from public.bau_periodo_premios;
insert into public.bau_periodo_premios (bau, ordem, tipo, quantidade, outfit, item, item_nome, chance) values
  -- BAÚ SEMANAL (30h)
  ('semanal',  1, 'points',          300, null, null, null, 200),
  ('semanal',  2, 'points',          600, null, null, null, 120),
  ('semanal',  3, 'points',         1500, null, null, null,  50),
  ('semanal',  4, 'points',         3000, null, null, null,  10),
  ('semanal',  5, 'gold_coins',   150000, null, null, null, 175),
  ('semanal',  6, 'gold_coins',   300000, null, null, null, 120),
  ('semanal',  7, 'gold_coins',   800000, null, null, null,  60),
  ('semanal',  8, 'gold_coins',  2000000, null, null, null,  20),
  ('semanal',  9, 'rubini_coins',      5, null, null, null,  40),
  ('semanal', 10, 'rubini_coins',     10, null, null, null,  20),
  ('semanal', 11, 'item', 1, null, 'bau-ouro',       'Baú de Ouro',       30),
  ('semanal', 12, 'item', 1, null, 'chave-ouro',     'Chave de Ouro',     40),
  ('semanal', 13, 'item', 1, null, 'bau-platina',    'Baú de Platina',    20),
  ('semanal', 14, 'item', 1, null, 'chave-platina',  'Chave de Platina',  30),
  ('semanal', 15, 'item', 1, null, 'bau-diamante',   'Baú de Diamante',   10),
  ('semanal', 16, 'item', 1, null, 'chave-diamante', 'Chave de Diamante', 20),
  ('semanal', 17, 'outfit', 0, 'retro-knight',   null, null, 5),
  ('semanal', 18, 'outfit', 0, 'retro-citizen',  null, null, 5),
  ('semanal', 19, 'outfit', 0, 'retro-warrior',  null, null, 5),
  ('semanal', 20, 'outfit', 0, 'retro-summoner', null, null, 5),
  ('semanal', 21, 'outfit', 0, 'retro-hunter',   null, null, 5),
  ('semanal', 22, 'outfit', 0, 'retro-mage',     null, null, 5),
  ('semanal', 23, 'outfit', 0, 'retro-nobleman', null, null, 5),
  -- BAÚ MENSAL (100h)
  ('mensal',  1, 'points',          1000, null, null, null, 185),
  ('mensal',  2, 'points',          2500, null, null, null, 100),
  ('mensal',  3, 'points',          5000, null, null, null,  40),
  ('mensal',  4, 'points',         10000, null, null, null,  10),
  ('mensal',  5, 'gold_coins',    500000, null, null, null, 170),
  ('mensal',  6, 'gold_coins',   1000000, null, null, null, 120),
  ('mensal',  7, 'gold_coins',   2500000, null, null, null,  50),
  ('mensal',  8, 'gold_coins',   6000000, null, null, null,  10),
  ('mensal',  9, 'rubini_coins',      15, null, null, null,  60),
  ('mensal', 10, 'rubini_coins',      30, null, null, null,  30),
  ('mensal', 11, 'rubini_coins',      50, null, null, null,  10),
  ('mensal', 12, 'item', 1, null, 'bau-platina',    'Baú de Platina',    40),
  ('mensal', 13, 'item', 1, null, 'chave-platina',  'Chave de Platina',  40),
  ('mensal', 14, 'item', 1, null, 'bau-diamante',   'Baú de Diamante',   30),
  ('mensal', 15, 'item', 1, null, 'chave-diamante', 'Chave de Diamante', 30),
  ('mensal', 16, 'item', 1, null, 'bau-twitch',     'Baú da Twitch',     20),
  ('mensal', 17, 'item', 1, null, 'chave-twitch',   'Chave da Twitch',   20),
  ('mensal', 18, 'outfit', 0, 'retro-knight',   null, null, 5),
  ('mensal', 19, 'outfit', 0, 'retro-citizen',  null, null, 5),
  ('mensal', 20, 'outfit', 0, 'retro-warrior',  null, null, 5),
  ('mensal', 21, 'outfit', 0, 'retro-summoner', null, null, 5),
  ('mensal', 22, 'outfit', 0, 'retro-hunter',   null, null, 5),
  ('mensal', 23, 'outfit', 0, 'retro-mage',     null, null, 5),
  ('mensal', 24, 'outfit', 0, 'retro-nobleman', null, null, 5);

-- 7) Começo e fim do período de cada baú (dia, semana de segunda a domingo, mês), em Brasília
create or replace function public.bau_horas_periodo(p_bau text, p_dia date)
returns daterange
language sql
immutable
set search_path = ''
as $$
  select case p_bau
    when 'diario'  then daterange(p_dia, p_dia + 1)
    when 'semanal' then daterange(date_trunc('week', p_dia)::date, date_trunc('week', p_dia)::date + 7)
    when 'mensal'  then daterange(date_trunc('month', p_dia)::date, (date_trunc('month', p_dia) + interval '1 month')::date)
  end;
$$;

create or replace function public.minutos_no_periodo(p_perfil uuid, p_periodo daterange)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(minutos), 0)::integer from public.assistido_dia
   where perfil_id = p_perfil and dia >= lower(p_periodo) and dia < upper(p_periodo);
$$;
revoke execute on function public.minutos_no_periodo(uuid, daterange) from public, anon, authenticated;

-- 8) Situação dos 3 baús pra pessoa (o site pergunta isso a cada minuto)
create or replace function public.meus_baus_horas()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  agora timestamp := now() at time zone 'America/Sao_Paulo';
  hoje date := agora::date;
  b public.bau_horas;
  per daterange;
  mins integer;
  ab timestamptz;
  lista jsonb := '[]'::jsonb;
begin
  for b in select * from public.bau_horas order by ordem loop
    per := public.bau_horas_periodo(b.id, hoje);
    mins := 0; ab := null;
    if eu is not null then
      mins := public.minutos_no_periodo(eu, per);
      select aberto_em into ab from public.bau_horas_resgates where perfil_id = eu and bau = b.id and periodo = lower(per);
    end if;
    lista := lista || jsonb_build_object(
      'id', b.id, 'nome', b.nome, 'horas', b.horas, 'minutos', mins,
      'aberto', ab is not null, 'aberto_em', ab,
      'estado', case when ab is not null then 'aberto' when mins >= b.horas * 60 then 'disponivel' else 'bloqueado' end,
      'inicio', lower(per), 'fim', upper(per) - 1,
      'segundos_para_virar', extract(epoch from upper(per)::timestamp - agora)::integer);
  end loop;
  return jsonb_build_object('ok', true, 'logado', eu is not null, 'baus', lista);
end;
$$;
revoke execute on function public.meus_baus_horas() from public;
grant execute on function public.meus_baus_horas() to anon, authenticated;

-- 9) Abrir um dos 3 baús: o banco confere as horas e se já abriu no período, e só então sorteia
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
    select x.ordem, x.tipo, x.quantidade, x.outfit, x.item, x.item_nome, x.chance from (
      select d.ordem, d.tipo, d.quantidade, d.outfit, d.item, d.item_nome, d.chance from public.bau_diario_premios d where b.id = 'diario'
      union all
      select p.ordem, p.tipo, p.quantidade, p.outfit, p.item, p.item_nome, p.chance from public.bau_periodo_premios p where p.bau = b.id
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
            case when pr.tipo = 'outfit' then 0 else qtd_final end, pr.outfit, null, false);

  select gold_coins, points, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object(
    'bau', b.id, 'tipo', pr.tipo, 'quantidade', qtd_final, 'moeda', tipo_final,
    'outfit', pr.outfit, 'outfit_nome', nome_outfit, 'repetido', repetido,
    'item', pr.item, 'item_nome', pr.item_nome, 'item_tem', tem_item,
    'inventario', item_novo is not null, 'item_inv', item_novo, 'item_inv_tem', tem_inv,
    'gold_coins', pf.gold_coins, 'points', pf.points, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.abrir_bau_horas(text) from public, anon;
grant execute on function public.abrir_bau_horas(text) to authenticated;

-- o nome antigo continua funcionando, mas agora segue a regra das horas (não gasta mais chave)
create or replace function public.abrir_bau_diario()
returns jsonb
language sql
security definer
set search_path = ''
as $$ select public.abrir_bau_horas('diario'); $$;
revoke execute on function public.abrir_bau_diario() from public, anon;
grant execute on function public.abrir_bau_diario() to authenticated;

-- 10) Presente diário (calendário) SEM a Chave do Baú Diário. O resto é igual ao recompensas-diarias.sql.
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
    "bau-twitch":"Baú da Twitch","chave-twitch":"Chave do Baú da Twitch","bau-prata":"Baú de Prata",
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

notify pgrst, 'reload schema';

-- Conferência: tem que aparecer semanal 1000 e mensal 1000, e as chaves de Platina e Diamante em gold_coins (Cash)
select bau, sum(chance) as soma_tem_que_dar_1000 from public.bau_periodo_premios group by bau order by bau;
select id, preco_chave, moeda_chave from public.loja_baus where id in ('platina', 'diamante') order by ordem;
