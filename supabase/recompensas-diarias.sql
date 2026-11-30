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
  moeda text not null check (moeda in ('points','rubini_coins','gold_coins')),
  quantidade integer not null check (quantidade > 0),
  primary key (season_id, dia)
);
delete from public.season_premios where season_id = '2026-12';
insert into public.season_premios (season_id, dia, moeda, quantidade) values
  ('2026-12',  1, 'points',        150),
  ('2026-12',  2, 'gold_coins',  30000),
  ('2026-12',  3, 'points',        150),
  ('2026-12',  4, 'gold_coins',  30000),
  ('2026-12',  5, 'points',        200),
  ('2026-12',  6, 'gold_coins',  40000),
  ('2026-12',  7, 'rubini_coins',    5),
  ('2026-12',  8, 'points',        150),
  ('2026-12',  9, 'gold_coins',  30000),
  ('2026-12', 10, 'points',        200),
  ('2026-12', 11, 'gold_coins',  40000),
  ('2026-12', 12, 'points',        200),
  ('2026-12', 13, 'gold_coins',  40000),
  ('2026-12', 14, 'rubini_coins',    5),
  ('2026-12', 15, 'points',        200),
  ('2026-12', 16, 'gold_coins',  40000),
  ('2026-12', 17, 'points',        200),
  ('2026-12', 18, 'gold_coins',  40000),
  ('2026-12', 19, 'points',        250),
  ('2026-12', 20, 'gold_coins',  50000),
  ('2026-12', 21, 'rubini_coins',    5),
  ('2026-12', 22, 'points',        200),
  ('2026-12', 23, 'gold_coins',  40000),
  ('2026-12', 24, 'points',        250),
  ('2026-12', 25, 'gold_coins', 100000),
  ('2026-12', 26, 'points',        250),
  ('2026-12', 27, 'gold_coins',  50000),
  ('2026-12', 28, 'points',        300),
  ('2026-12', 29, 'gold_coins',  70000),
  ('2026-12', 30, 'points',        300),
  ('2026-12', 31, 'rubini_coins',   10);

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
begin
  -- a season de agora; se não tiver, a próxima; se não tiver, a última
  select * into s from public.seasons where v_hoje between inicio and fim order by inicio limit 1;
  if s.id is null then select * into s from public.seasons where inicio > v_hoje order by inicio limit 1; end if;
  if s.id is null then select * into s from public.seasons order by fim desc limit 1; end if;
  if s.id is null then return jsonb_build_object('season', null); end if;

  select coalesce(jsonb_agg(jsonb_build_object('dia', dia, 'moeda', moeda, 'quantidade', quantidade) order by dia), '[]'::jsonb)
    into v_premios from public.season_premios where season_id = s.id;

  if v_id is not null then
    select count(*), coalesce(bool_or(data = v_hoje), false) into v_abertos, v_hoje_feito
      from public.season_resgates where perfil_id = v_id and season_id = s.id;
  end if;

  return jsonb_build_object(
    'season', s.id, 'nome', s.nome, 'inicio', s.inicio, 'fim', s.fim,
    'estado', case when v_hoje < s.inicio then 'antes' when v_hoje > s.fim then 'acabou' else 'rolando' end,
    'logado', v_id is not null,
    'abertos', v_abertos,
    'abriu_hoje', v_hoje_feito,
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
  v_nomes jsonb := '{"points":"Points","rubini_coins":"Rubini Coins","gold_coins":"Cash"}';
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

  insert into public.season_resgates (perfil_id, season_id, dia, data, moeda, quantidade)
    values (v_id, s.id, v_dia, v_hoje, p.moeda, p.quantidade);
  update public.perfis set
    points       = points       + case when p.moeda = 'points'       then p.quantidade else 0 end,
    rubini_coins = rubini_coins + case when p.moeda = 'rubini_coins' then p.quantidade else 0 end,
    gold_coins   = gold_coins   + case when p.moeda = 'gold_coins'   then p.quantidade else 0 end
  where id = v_id;
  insert into public.extrato (perfil_id, moeda, quantidade, motivo)
    values (v_id, p.moeda, p.quantidade, s.nome || ': presente do Dia ' || v_dia);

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
