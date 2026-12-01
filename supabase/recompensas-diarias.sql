-- =====================================================================
-- bnhsz.com.br: RECOMPENSAS DIÁRIAS (season mensal) + moeda GOLD COINS
-- Pode rodar mais de uma vez sem problema.
-- Regras:
--   * Cada season tem início e fim (dezembro/2026: 01/12 a 31/12).
--   * 1 presente por dia por conta. O dia vira à meia-noite de Brasília.
--   * Cada dia que a pessoa abre, ganha o PRÓXIMO presente da lista
--     (Dia 1, Dia 2, ...). Perdeu um dia? Não zera, mas sobra menos dia
--     no mês pra chegar no último presente.
--   * Pra mudar os prêmios: troque os números da parte 3 e rode de novo.
--   * Horas de live por semana (pedido em 01/12/2026): Dias 1-7 livres; Dias 8-14
--     precisam de 7h assistidas NA SEASON; 15-21 de 14h; 22 em diante de 21h.
--     Pra mudar, troque os números da função season_horas_minimas (parte 4b).
-- =====================================================================

-- 0) Limpa a versão semanal antiga (nunca foi usada no site)
drop function if exists public.minha_diaria();
drop function if exists public.abrir_diaria();
drop table if exists public.diaria_resgates;
drop table if exists public.diaria_valores;

-- 1) Nova moeda: Cash (no banco se chama gold_coins; o site mostra "Cash")
alter table public.perfis add column if not exists gold_coins bigint not null default 0;

-- 2) Seasons
create table if not exists public.seasons (
  id text primary key,
  nome text not null,
  inicio date not null,
  fim date not null
);
insert into public.seasons (id, nome, inicio, fim) values
  ('2026-12', 'Season de Dezembro', '2026-12-01', '2026-12-31')
on conflict (id) do update set nome = excluded.nome, inicio = excluded.inicio, fim = excluded.fim;

alter table public.seasons enable row level security;
revoke insert, update, delete on public.seasons from anon, authenticated;
grant select on public.seasons to anon, authenticated;
drop policy if exists "Todos veem as seasons" on public.seasons;
create policy "Todos veem as seasons" on public.seasons for select to anon, authenticated using (true);

-- 3) Prêmio de cada dia (moeda: points, rubini_coins ou gold_coins)
create table if not exists public.season_premios (
  season_id text not null references public.seasons(id) on delete cascade,
  dia integer not null check (dia > 0),
  moeda text not null,   -- moeda (points, rubini_coins, gold_coins) ou item (bau-..., chave-..., boost-...)
  quantidade integer not null check (quantidade > 0),
  primary key (season_id, dia)
);
-- O prêmio pode ser moeda ou item (baú, chave, boost). Pedido em 01/12/2026.
alter table public.season_premios drop constraint if exists season_premios_moeda_check;
alter table public.season_premios add constraint season_premios_moeda_check check (moeda in (
  'points','rubini_coins','gold_coins',
  'bau-twitch','chave-twitch','bau-prata','chave-prata','boost-exp-50','boost-exp-100'));
delete from public.season_premios where season_id = '2026-12';
insert into public.season_premios (season_id, dia, moeda, quantidade) values
  ('2026-12',  1, 'points', 75),
  ('2026-12',  2, 'gold_coins',    50000),
  ('2026-12',  3, 'points', 100),
  ('2026-12',  4, 'gold_coins',    60000),
  ('2026-12',  5, 'boost-exp-50',      1),
  ('2026-12',  6, 'points', 100),
  ('2026-12',  7, 'bau-prata',         1),
  ('2026-12',  8, 'gold_coins',    70000),
  ('2026-12',  9, 'points', 125),
  ('2026-12', 10, 'gold_coins',    80000),
  ('2026-12', 11, 'rubini_coins', 3),
  ('2026-12', 12, 'points', 125),
  ('2026-12', 13, 'gold_coins',    90000),
  ('2026-12', 14, 'chave-prata',       1),
  ('2026-12', 15, 'points', 125),
  ('2026-12', 16, 'gold_coins',    90000),
  ('2026-12', 17, 'boost-exp-100',     1),
  ('2026-12', 18, 'points', 150),
  ('2026-12', 19, 'gold_coins',   100000),
  ('2026-12', 20, 'points', 150),
  ('2026-12', 21, 'rubini_coins', 3),
  ('2026-12', 22, 'gold_coins',   100000),
  ('2026-12', 23, 'points', 150),
  ('2026-12', 24, 'gold_coins',   110000),
  ('2026-12', 25, 'points', 175),
  ('2026-12', 26, 'gold_coins',   120000),
  ('2026-12', 27, 'points', 225),
  ('2026-12', 28, 'bau-twitch',        1),
  ('2026-12', 29, 'gold_coins',   130000),
  ('2026-12', 30, 'rubini_coins', 7),
  ('2026-12', 31, 'chave-twitch',      1);

alter table public.season_premios enable row level security;
revoke insert, update, delete on public.season_premios from anon, authenticated;
grant select on public.season_premios to anon, authenticated;
drop policy if exists "Todos veem os premios" on public.season_premios;
create policy "Todos veem os premios" on public.season_premios for select to anon, authenticated using (true);

-- 4) Histórico: 1 linha por presente aberto (o banco não deixa repetir dia nem data)
create table if not exists public.season_resgates (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  season_id text not null references public.seasons(id) on delete cascade,
  dia integer not null,
  data date not null,                       -- dia em Brasília
  moeda text not null,
  quantidade integer not null,
  criado_em timestamptz not null default now(),
  unique (perfil_id, season_id, dia),
  unique (perfil_id, data)
);
create index if not exists season_resgates_perfil_idx on public.season_resgates (perfil_id, season_id);
alter table public.season_resgates enable row level security;
revoke all on public.season_resgates from anon;
revoke insert, update, delete on public.season_resgates from authenticated;
grant select on public.season_resgates to authenticated;
drop policy if exists "Ver os proprios presentes" on public.season_resgates;
create policy "Ver os proprios presentes" on public.season_resgates
  for select to authenticated
  using (perfil_id = (select auth.uid()) or (select public.sou_admin()));

-- 4b) Horas de live que cada dia precisa (contadas só dentro da season)
create or replace function public.season_horas_minimas(p_dia integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case when p_dia <= 7 then 0 when p_dia <= 14 then 7 when p_dia <= 21 then 14 else 21 end;
$$;
grant execute on function public.season_horas_minimas(integer) to anon, authenticated;

-- minutos de live que a pessoa assistiu dentro das datas da season
create or replace function public.minutos_na_season(p_perfil uuid, p_inicio date, p_fim date)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(a.minutos), 0)::integer from public.assistido a
   where a.perfil_id = p_perfil
     and (coalesce(a.live_inicio, a.ultimo_aviso, now()) at time zone 'America/Sao_Paulo')::date between p_inicio and p_fim;
$$;
revoke execute on function public.minutos_na_season(uuid, date, date) from public, anon, authenticated;

-- 5) Situação de hoje (o site usa pra desenhar o calendário)
create or replace function public.minha_season()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid := (select auth.uid());
  v_agora timestamp := now() at time zone 'America/Sao_Paulo';
  v_hoje date := v_agora::date;
  s public.seasons;
  v_abertos integer := 0;
  v_hoje_feito boolean := false;
  v_premios jsonb;
  v_minutos integer := 0;
begin
  -- a season de agora; se não tiver, a próxima; se não tiver, a última
  select * into s from public.seasons where v_hoje between inicio and fim order by inicio limit 1;
  if s.id is null then select * into s from public.seasons where inicio > v_hoje order by inicio limit 1; end if;
  if s.id is null then select * into s from public.seasons order by fim desc limit 1; end if;
  if s.id is null then return jsonb_build_object('season', null); end if;

  select coalesce(jsonb_agg(jsonb_build_object('dia', dia, 'moeda', moeda, 'quantidade', quantidade,
           'horas', public.season_horas_minimas(dia)) order by dia), '[]'::jsonb)
    into v_premios from public.season_premios where season_id = s.id;

  if v_id is not null then
    select count(*), coalesce(bool_or(data = v_hoje), false) into v_abertos, v_hoje_feito
      from public.season_resgates where perfil_id = v_id and season_id = s.id;
    v_minutos := public.minutos_na_season(v_id, s.inicio, s.fim);
  end if;

  return jsonb_build_object(
    'season', s.id, 'nome', s.nome, 'inicio', s.inicio, 'fim', s.fim,
    'estado', case when v_hoje < s.inicio then 'antes' when v_hoje > s.fim then 'acabou' else 'rolando' end,
    'logado', v_id is not null,
    'abertos', v_abertos,
    'abriu_hoje', v_hoje_feito,
    'minutos_season', v_minutos,
    'dias_restantes', greatest(0, s.fim - greatest(v_hoje, s.inicio) + 1),
    'premios', v_premios,
    'segundos_para_virar', extract(epoch from (v_hoje + 1)::timestamp - v_agora)::integer
  );
end;
$$;
revoke execute on function public.minha_season() from public;
grant execute on function public.minha_season() to anon, authenticated;

-- Inventário de baús e chaves de cada pessoa (página Baús).
-- item = 'bau-<tipo>' ou 'chave-<tipo>'. Só o banco mexe; cada pessoa só vê o próprio.
create table if not exists public.inventario (
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  item text not null,
  quantidade integer not null default 0 check (quantidade >= 0),
  atualizado_em timestamptz not null default now(),
  primary key (perfil_id, item)
);
alter table public.inventario enable row level security;
revoke all on public.inventario from anon;
revoke insert, update, delete on public.inventario from authenticated;
grant select on public.inventario to authenticated;
drop policy if exists "Ver o proprio inventario" on public.inventario;
create policy "Ver o proprio inventario" on public.inventario
  for select to authenticated using (perfil_id = (select auth.uid()) or (select public.sou_admin()));

-- 6) Abrir o presente de hoje: confere tudo no banco e dá o prêmio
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

  -- trava a conta enquanto confere (dois cliques ao mesmo tempo não dão dois presentes)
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
    -- baú ou chave: vai pro inventário (página Baús)
    insert into public.inventario (perfil_id, item, quantidade) values (v_id, p.moeda, p.quantidade)
      on conflict (perfil_id, item) do update set quantidade = public.inventario.quantidade + excluded.quantidade, atualizado_em = now();
  elsif p.moeda like 'boost-%' then
    -- boost: soma as horas da boost da loja (ex.: 10h de live) no tempo que a pessoa já tem
    select horas into v_horas from public.loja_boosts where id = substring(p.moeda from 7);
    if v_horas is null then raise exception 'Boost não encontrada'; end if;
    insert into public.boosts_ativos (perfil_id, boost_id, minutos_restantes, atualizado_em)
      values (v_id, substring(p.moeda from 7), v_horas * 60 * p.quantidade, now())
      on conflict (perfil_id, boost_id) do update
        set minutos_restantes = public.boosts_ativos.minutos_restantes + excluded.minutos_restantes,
            atualizado_em = now();
  end if;

  -- todo dia que abre o presente também ganha 1 chave do Baú Diário (pedido em 30/11/2026)
  insert into public.inventario (perfil_id, item, quantidade) values (v_id, 'chave-diario', 1)
    on conflict (perfil_id, item) do update set quantidade = public.inventario.quantidade + 1, atualizado_em = now();

  return (select jsonb_build_object('dia', v_dia, 'moeda', p.moeda, 'quantidade', p.quantidade,
                 'nome_moeda', v_nomes->>p.moeda, 'chave_diaria', 1,
                 'points', points, 'rubini_coins', rubini_coins, 'gold_coins', gold_coins)
            from public.perfis where id = v_id);
end;
$$;
revoke execute on function public.abrir_presente() from public, anon;
grant execute on function public.abrir_presente() to authenticated;

notify pgrst, 'reload schema';

-- 7) Conferência: deve aparecer o total do mês de cada moeda.
select moeda, sum(quantidade) as total_no_mes, count(*) as dias
  from public.season_premios where season_id = '2026-12' group by moeda order by moeda;
