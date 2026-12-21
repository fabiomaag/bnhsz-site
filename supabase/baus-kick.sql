-- =====================================================================
-- Baús da Kick (21/12/2026): Baú Diário, Semanal e Mensal da Kick
--  * Abrem com as horas assistidas NA KICK (tabela assistido_kick), separado da Twitch:
--    quem assiste nas duas pode abrir os baús das duas.
--  * Mesmas horas (3h no dia, 30h na semana, 100h no mês) e MESMOS prêmios dos baús da Twitch
--    (bau_diario_premios e bau_periodo_premios): mudou o prêmio de um, muda dos dois.
--  * Ids novos: kick-diario, kick-semanal, kick-mensal.
-- Pode rodar mais de uma vez. Precisa de baus-por-horas.sql, baus-raridade.sql e kick.sql já rodados.
-- =====================================================================

-- 1) Os 3 baús novos (horas iguais às dos baús da Twitch)
alter table public.bau_horas drop constraint if exists bau_horas_id_check;
alter table public.bau_horas add constraint bau_horas_id_check
  check (id in ('diario', 'semanal', 'mensal', 'kick-diario', 'kick-semanal', 'kick-mensal'));
insert into public.bau_horas (id, nome, horas, ordem)
select 'kick-' || id, nome || ' Kick', horas, ordem + 10 from public.bau_horas where id in ('diario', 'semanal', 'mensal')
on conflict (id) do update set nome = excluded.nome, horas = excluded.horas, ordem = excluded.ordem;

-- 2) Minutos assistidos na Kick por DIA (Brasília), igual ao assistido_dia da Twitch
create table if not exists public.assistido_kick_dia (
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  dia date not null,
  minutos integer not null default 0 check (minutos >= 0),
  primary key (perfil_id, dia)
);
alter table public.assistido_kick_dia enable row level security;
revoke all on public.assistido_kick_dia from anon;
revoke insert, update, delete on public.assistido_kick_dia from authenticated;
grant select on public.assistido_kick_dia to authenticated;
drop policy if exists "Ver os proprios minutos da Kick por dia" on public.assistido_kick_dia;
create policy "Ver os proprios minutos da Kick por dia" on public.assistido_kick_dia
  for select to authenticated using (perfil_id = (select auth.uid()));

-- primeira vez: traz o que já foi assistido na Kick (cada live entra no dia em que começou)
do $$
begin
  if not exists (select 1 from public.assistido_kick_dia) then
    insert into public.assistido_kick_dia (perfil_id, dia, minutos)
    select perfil_id, (coalesce(live_inicio, ultimo_aviso, now()) at time zone 'America/Sao_Paulo')::date, sum(minutos)
      from public.assistido_kick where minutos > 0
      group by 1, 2
    on conflict (perfil_id, dia) do nothing;
  end if;
end $$;

create or replace function public.anotar_minutos_kick_do_dia()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare mais integer := new.minutos - case when tg_op = 'UPDATE' then coalesce(old.minutos, 0) else 0 end;
begin
  if mais > 0 then
    insert into public.assistido_kick_dia (perfil_id, dia, minutos)
      values (new.perfil_id, (now() at time zone 'America/Sao_Paulo')::date, mais)
      on conflict (perfil_id, dia) do update set minutos = public.assistido_kick_dia.minutos + excluded.minutos;
  end if;
  return new;
end;
$$;
revoke execute on function public.anotar_minutos_kick_do_dia() from public, anon, authenticated;
drop trigger if exists anotar_minutos_kick_do_dia on public.assistido_kick;
create trigger anotar_minutos_kick_do_dia
  after insert or update of minutos on public.assistido_kick
  for each row execute function public.anotar_minutos_kick_do_dia();

-- 3) Período dos baús da Kick = o mesmo do baú da Twitch de mesmo nome
create or replace function public.bau_horas_periodo(p_bau text, p_dia date)
returns daterange
language sql
immutable
set search_path = ''
as $$
  select case replace(p_bau, 'kick-', '')
    when 'diario'  then daterange(p_dia, p_dia + 1)
    when 'semanal' then daterange(date_trunc('week', p_dia)::date, date_trunc('week', p_dia)::date + 7)
    when 'mensal'  then daterange(date_trunc('month', p_dia)::date, (date_trunc('month', p_dia) + interval '1 month')::date)
  end;
$$;

create or replace function public.minutos_kick_no_periodo(p_perfil uuid, p_periodo daterange)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(minutos), 0)::integer from public.assistido_kick_dia
   where perfil_id = p_perfil and dia >= lower(p_periodo) and dia < upper(p_periodo);
$$;
revoke execute on function public.minutos_kick_no_periodo(uuid, daterange) from public, anon, authenticated;

-- 4) Situação dos 6 baús pra pessoa (Twitch + Kick)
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
      mins := case when b.id like 'kick-%' then public.minutos_kick_no_periodo(eu, per) else public.minutos_no_periodo(eu, per) end;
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

-- 5) Abrir: Kick conta as horas da Kick e sorteia nos prêmios do baú da Twitch de mesmo nome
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
  base text;
begin
  if eu is null then raise exception 'Entre com a Twitch primeiro'; end if;
  select * into b from public.bau_horas where id = p_bau;
  if b.id is null then raise exception 'Baú não encontrado'; end if;
  base := replace(b.id, 'kick-', '');   -- Baús da Kick: mesmos prêmios do baú da Twitch

  -- trava a conta enquanto confere (dois cliques ao mesmo tempo não abrem duas vezes)
  perform 1 from public.perfis where id = eu for update;
  if not found then raise exception 'Conta não encontrada'; end if;

  per := public.bau_horas_periodo(b.id, (now() at time zone 'America/Sao_Paulo')::date);
  if exists (select 1 from public.bau_horas_resgates where perfil_id = eu and bau = b.id and periodo = lower(per)) then
    raise exception 'Você já abriu esse baú neste período';
  end if;
  mins := case when b.id like 'kick-%' then public.minutos_kick_no_periodo(eu, per) else public.minutos_no_periodo(eu, per) end;
  if mins < b.horas * 60 then
    raise exception 'Faltam horas de live: precisa de % horas e você tem % min', b.horas, mins;
  end if;

  insert into public.bau_horas_resgates (perfil_id, bau, periodo, minutos) values (eu, b.id, lower(per), mins);

  -- sorteio de 1 a 1000 feito aqui no servidor
  sorteio := 1 + floor(random() * 1000)::integer;
  for pr in
    select x.ordem, x.tipo, x.quantidade, x.outfit, x.addon, x.sexo, x.item, x.item_nome, x.chance from (
      select d.ordem, d.tipo, d.quantidade, d.outfit, null::integer as addon, null::text as sexo, d.item, d.item_nome, d.chance
        from public.bau_diario_premios d where base = 'diario'
      union all
      select p.ordem, p.tipo, p.quantidade, p.outfit, p.addon, p.sexo, p.item, p.item_nome, p.chance
        from public.bau_periodo_premios p where p.bau = base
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
  elsif pr.tipo = 'addon' then
    -- addon de um sexo só (Mage = male, Summoner = female): o item já leva o sexo no nome (ex.: addon-2-mage-male)
    -- e ao aplicar ele só libera naquele sexo (aplicar_item, inventario-outfits.sql)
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
    values (eu, b.id, case when pr.tipo = 'item' then pr.item else pr.tipo end,
            case when pr.tipo in ('outfit', 'addon') then 0 else qtd_final end, pr.outfit, pr.addon, false);

  select gold_coins, points, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object(
    'bau', b.id, 'tipo', pr.tipo, 'quantidade', qtd_final, 'moeda', tipo_final,
    'outfit', pr.outfit, 'outfit_nome', nome_outfit, 'addon', pr.addon, 'sexo', pr.sexo, 'repetido', repetido,
    'item', pr.item, 'item_nome', pr.item_nome, 'item_tem', tem_item,
    'inventario', item_novo is not null, 'item_inv', item_novo, 'item_inv_tem', tem_inv,
    'gold_coins', pf.gold_coins, 'points', pf.points, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.abrir_bau_horas(text) from public, anon;
grant execute on function public.abrir_bau_horas(text) to authenticated;
