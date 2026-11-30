-- =====================================================================
-- bnhsz.com.br: RECOMPENSAS DIÁRIAS (presente de cada dia, Dia 1 ao Dia 7)
-- Pode rodar mais de uma vez sem problema.
-- Pra mudar os valores depois: troque os números da parte 1 e rode tudo de novo.
-- Regras:
--   * 1 presente por dia por conta. O dia vira à meia-noite de Brasília.
--   * Abriu ontem e abre hoje: avança um dia (Dia 1, 2, 3 ... 7).
--   * Ficou um dia sem abrir: volta pro Dia 1.
--   * Depois do Dia 7 recomeça no Dia 1.
-- =====================================================================

-- 1) Quanto vale cada dia (em Points)
create table if not exists public.diaria_valores (
  dia integer primary key check (dia between 1 and 7),
  points integer not null check (points > 0)
);

insert into public.diaria_valores (dia, points) values
  (1,  10),
  (2,  15),
  (3,  20),
  (4,  25),
  (5,  30),
  (6,  40),
  (7, 100)
on conflict (dia) do update set points = excluded.points;

alter table public.diaria_valores enable row level security;
revoke insert, update, delete on public.diaria_valores from anon, authenticated;
grant select on public.diaria_valores to anon, authenticated;
drop policy if exists "Todos veem os valores" on public.diaria_valores;
create policy "Todos veem os valores" on public.diaria_valores
  for select to anon, authenticated using (true);

-- 2) Histórico: uma linha por conta por dia (o banco não deixa repetir o mesmo dia)
create table if not exists public.diaria_resgates (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  data date not null,                 -- dia em Brasília
  dia integer not null check (dia between 1 and 7),
  points integer not null,
  criado_em timestamptz not null default now(),
  unique (perfil_id, data)
);
create index if not exists diaria_resgates_perfil_idx on public.diaria_resgates (perfil_id, data desc);
alter table public.diaria_resgates enable row level security;
revoke all on public.diaria_resgates from anon;
revoke insert, update, delete on public.diaria_resgates from authenticated;
grant select on public.diaria_resgates to authenticated;
drop policy if exists "Ver os proprios resgates diarios" on public.diaria_resgates;
create policy "Ver os proprios resgates diarios" on public.diaria_resgates
  for select to authenticated
  using (perfil_id = (select auth.uid()) or (select public.sou_admin()));

-- 3) Situação de hoje (o site usa pra desenhar o calendário)
create or replace function public.minha_diaria()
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
  v_ult public.diaria_resgates;
  v_dia integer;
  v_feito boolean := false;
  v_valores jsonb;
begin
  select coalesce(jsonb_agg(points order by dia), '[]'::jsonb) into v_valores from public.diaria_valores;
  if v_id is not null then
    select * into v_ult from public.diaria_resgates
      where perfil_id = v_id order by data desc limit 1;
  end if;

  if v_ult.data = v_hoje then
    v_dia := v_ult.dia; v_feito := true;            -- já abriu hoje
  elsif v_ult.data = v_hoje - 1 then
    v_dia := v_ult.dia % 7 + 1;                      -- sequência continua
  else
    v_dia := 1;                                      -- começa (ou recomeça)
  end if;

  return jsonb_build_object(
    'logado', v_id is not null,
    'dia', v_dia,
    'ja_abriu', v_feito,
    'valores', v_valores,
    'segundos_para_virar', extract(epoch from (v_hoje + 1)::timestamp - v_agora)::integer
  );
end;
$$;
revoke execute on function public.minha_diaria() from public;
grant execute on function public.minha_diaria() to anon, authenticated;

-- 4) Abrir o presente de hoje: confere tudo no banco e dá os Points
create or replace function public.abrir_diaria()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := (select auth.uid());
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_points integer;
  v_ult public.diaria_resgates;
  v_dia integer;
  v_valor integer;
begin
  if v_id is null then raise exception 'Entre com a Twitch primeiro'; end if;

  -- trava a conta enquanto confere (dois cliques ao mesmo tempo não dão dois presentes)
  select points into v_points from public.perfis where id = v_id for update;
  if v_points is null then raise exception 'Conta não encontrada'; end if;

  select * into v_ult from public.diaria_resgates
    where perfil_id = v_id order by data desc limit 1;
  if v_ult.data = v_hoje then raise exception 'Presente de hoje já aberto'; end if;
  v_dia := case when v_ult.data = v_hoje - 1 then v_ult.dia % 7 + 1 else 1 end;

  select points into v_valor from public.diaria_valores where dia = v_dia;
  if v_valor is null then raise exception 'Recompensa não configurada'; end if;

  insert into public.diaria_resgates (perfil_id, data, dia, points)
    values (v_id, v_hoje, v_dia, v_valor);
  update public.perfis set points = points + v_valor where id = v_id;
  insert into public.extrato (perfil_id, moeda, quantidade, motivo)
    values (v_id, 'points', v_valor, 'Recompensa diária (Dia ' || v_dia || ')');

  return jsonb_build_object('dia', v_dia, 'ganhou', v_valor, 'points', v_points + v_valor);
end;
$$;
revoke execute on function public.abrir_diaria() from public, anon;
grant execute on function public.abrir_diaria() to authenticated;

notify pgrst, 'reload schema';

-- 5) Conferência: deve aparecer a lista Dia 1 ao Dia 7 com os valores.
select dia, points from public.diaria_valores order by dia;
