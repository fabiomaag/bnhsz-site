-- =====================================================================
-- RECOMPENSAS DIÁRIAS: dia 11 = Baú Lendário, dia 15 = Chave do Baú Lendário (08/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: baus-raridade.sql.
-- Quem já abriu o dia 11 ou 15 continua com o que ganhou; vale pra quem ainda não abriu.
-- =====================================================================

alter table public.season_premios drop constraint if exists season_premios_moeda_check;
alter table public.season_premios add constraint season_premios_moeda_check check (moeda in (
  'points','rubini_coins','gold_coins',
  'bau-twitch','chave-twitch','bau-lendario','chave-lendario','bau-mitico','chave-mitico','bau-prata','chave-prata','boost-exp-50','boost-exp-100'));
update public.season_premios set moeda = 'bau-lendario',   quantidade = 1 where season_id = '2026-12' and dia = 11;
update public.season_premios set moeda = 'chave-lendario', quantidade = 1 where season_id = '2026-12' and dia = 15;

-- presente diário com os nomes novos (o resto é igual ao baus-por-horas.sql)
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
    "bau-lendario":"Baú Lendário","chave-lendario":"Chave do Baú Lendário",
    "bau-mitico":"Baú Mítico","chave-mitico":"Chave do Baú Mítico","bau-prata":"Baú de Prata",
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

-- Conferência: dia 11 bau-lendario e dia 15 chave-lendario
select dia, moeda, quantidade from public.season_premios where season_id = '2026-12' and dia in (11, 15) order by dia;
