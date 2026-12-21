-- =====================================================================
-- 21/12  Games > Hordas (nome no site: Endless Respawn): partidas, ranking, Cash/Points do chão e roletar
-- Pontos = monstros mortos (1 por monstro). A partida não tem fim: quando a pessoa morre,
-- o site manda os pontos (hd_terminar) e eles entram no ranking (hd_placar = melhor partida de cada um).
-- O banco anota a hora em que a partida começou (hd_iniciar) e não aceita mais pontos do que
-- dá pra fazer no tempo que passou de verdade (no máximo 15 monstros por segundo).
-- Rode tudo de uma vez no SQL Editor do Supabase. Pode rodar de novo sem problema.
-- =====================================================================

-- 1) Partidas
create table if not exists public.hd_partidas (
  id           bigint generated always as identity primary key,
  perfil_id    uuid not null references public.perfis(id) on delete cascade,
  vocacao      text not null,
  iniciada_em  timestamptz not null default now(),
  terminada_em timestamptz,
  pontos       integer,
  segundos     integer,
  level        integer,
  gold         integer
);
-- 22/12: Cash e Points pegos no chão durante a partida e quantas vezes roletou as melhorias
alter table public.hd_partidas add column if not exists cash integer not null default 0;
alter table public.hd_partidas add column if not exists points integer not null default 0;
alter table public.hd_partidas add column if not exists roletadas integer not null default 0;
create index if not exists hd_partidas_pontos on public.hd_partidas (pontos desc) where pontos is not null;
create index if not exists hd_partidas_perfil on public.hd_partidas (perfil_id, iniciada_em desc);
alter table public.hd_partidas enable row level security;
revoke all on public.hd_partidas from anon, authenticated;

-- 2) Começar uma partida (a que estava aberta e não foi terminada fica com 0 pontos)
create or replace function public.hd_iniciar(p_vocacao text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  ultima timestamptz;
  novo bigint;
  voc text := case when p_vocacao in ('knight','paladin','sorcerer','druid') then p_vocacao else null end;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a Twitch para entrar no ranking.'); end if;
  if voc is null then return jsonb_build_object('ok', false, 'erro', 'Vocação inválida.'); end if;
  select max(iniciada_em) into ultima from public.hd_partidas where perfil_id = eu;
  if ultima is not null and ultima > now() - interval '2 seconds' then
    return jsonb_build_object('ok', false, 'erro', 'Calma! Espere 2 segundinhos para começar outra.');
  end if;
  update public.hd_partidas set terminada_em = now(), pontos = 0, segundos = 0
   where perfil_id = eu and terminada_em is null;
  insert into public.hd_partidas (perfil_id, vocacao) values (eu, voc) returning id into novo;
  return jsonb_build_object('ok', true, 'id', novo);
end;
$$;
revoke execute on function public.hd_iniciar(text) from public, anon;
grant execute on function public.hd_iniciar(text) to authenticated;

-- 3) Terminar (morreu ou desistiu): guarda os pontos, paga o Cash e os Points pegos no chão
--    e devolve o recorde e a posição no ranking.
--    Cash: cai em média 1.000 por minuto (moedas de 100) -> o banco aceita no máximo 1 moeda a cada 6 s de partida.
--    Points: 1 a cada 10 minutos -> no máximo 1 a cada 600 s de partida.
drop function if exists public.hd_terminar(bigint, integer, integer, integer, integer);
create or replace function public.hd_terminar(p_id bigint, p_pontos integer, p_segundos integer, p_level integer default 1,
                                              p_cash integer default 0, p_points integer default 0)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  pt public.hd_partidas%rowtype;
  real_seg integer;
  seg integer;
  pts integer;
  v_cash integer;
  pp integer;
  rec integer;
  pos bigint;
  saldo_cash bigint;
  saldo_pts bigint;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a Twitch para entrar no ranking.'); end if;
  select * into pt from public.hd_partidas where id = p_id and perfil_id = eu for update;
  if not found then return jsonb_build_object('ok', false, 'erro', 'Partida não encontrada.'); end if;
  if pt.terminada_em is not null then return jsonb_build_object('ok', false, 'erro', 'Essa partida já foi encerrada.'); end if;
  real_seg := floor(extract(epoch from now() - pt.iniciada_em))::integer;
  seg := greatest(0, least(coalesce(p_segundos, 0), real_seg + 5));
  pts := greatest(0, coalesce(p_pontos, 0));
  if pts > 15 * seg + 100 then
    update public.hd_partidas set terminada_em = now(), pontos = 0, segundos = seg where id = p_id;
    return jsonb_build_object('ok', false, 'erro', 'Os pontos não bateram com o tempo da partida.');
  end if;
  v_cash := case when pts > 0 then least(greatest(0, coalesce(p_cash, 0)) / 100, seg / 6) * 100 else 0 end;
  pp := case when pts > 0 then least(greatest(0, coalesce(p_points, 0)), seg / 600) else 0 end;
  update public.hd_partidas
     set terminada_em = now(), pontos = pts, segundos = seg,
         level = greatest(1, least(coalesce(p_level, 1), 1000)), cash = v_cash, points = pp
   where id = p_id;
  if v_cash > 0 then
    update public.perfis set gold_coins = gold_coins + v_cash where id = eu;
    insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (eu, 'gold_coins', v_cash, 'Endless Respawn: Cash pego no chão');
  end if;
  if pp > 0 then
    update public.perfis set points = points + pp where id = eu;
    insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (eu, 'points', pp, 'Endless Respawn: Points pegos no chão');
  end if;
  select gold_coins, points into saldo_cash, saldo_pts from public.perfis where id = eu;
  select max(pontos) into rec from public.hd_partidas where perfil_id = eu and pontos > 0;
  select count(*) + 1 into pos
    from (select perfil_id, max(pontos) as m from public.hd_partidas where pontos > 0 group by perfil_id) x
   where x.m > coalesce(rec, 0);
  return jsonb_build_object('ok', true, 'pontos', pts, 'recorde', coalesce(rec, 0), 'posicao', case when coalesce(rec, 0) > 0 then pos end,
                            'cash', v_cash, 'points', pp, 'gold_coins', saldo_cash, 'saldo_points', saldo_pts);
end;
$$;
revoke execute on function public.hd_terminar(bigint, integer, integer, integer, integer, integer) from public, anon;
grant execute on function public.hd_terminar(bigint, integer, integer, integer, integer, integer) to authenticated;

-- 3b) Roletar as melhorias do level: custa 1 Point (só na partida aberta de quem está jogando)
create or replace function public.hd_roletar(p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  saldo bigint;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a Twitch para roletar.'); end if;
  perform 1 from public.hd_partidas where id = p_id and perfil_id = eu and terminada_em is null;
  if not found then return jsonb_build_object('ok', false, 'erro', 'Partida não encontrada.'); end if;
  select points into saldo from public.perfis where id = eu for update;
  if coalesce(saldo, 0) < 1 then return jsonb_build_object('ok', false, 'erro', 'Você não tem Points para roletar.', 'points', coalesce(saldo, 0)); end if;
  update public.perfis set points = points - 1 where id = eu returning points into saldo;
  update public.hd_partidas set roletadas = roletadas + 1 where id = p_id;
  insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (eu, 'points', -1, 'Endless Respawn: roletar melhorias');
  return jsonb_build_object('ok', true, 'points', saldo);
end;
$$;
revoke execute on function public.hd_roletar(bigint) from public, anon;
grant execute on function public.hd_roletar(bigint) to authenticated;

-- 4) Ranking: a melhor partida de cada pessoa (empate = quem fez primeiro). Top 50 + a linha de quem está logado.
create or replace function public.hd_placar()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  top jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('posicao', posicao, 'nome', nome, 'login', twitch_login, 'foto', foto_url,
                                               'pontos', pontos, 'segundos', segundos, 'level', level, 'vocacao', vocacao, 'eu', perfil_id = eu) order by posicao), '[]'::jsonb)
    into top
    from (select b.*, coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome') as nome, p.twitch_login, p.foto_url,
                 row_number() over (order by b.pontos desc, b.terminada_em asc) as posicao
            from (select distinct on (h.perfil_id) h.perfil_id, h.pontos, h.segundos, h.level, h.vocacao, h.terminada_em
                    from public.hd_partidas h where h.pontos > 0
                   order by h.perfil_id, h.pontos desc, h.terminada_em asc) b
            join public.perfis p on p.id = b.perfil_id) t
   where posicao <= 50 or perfil_id = eu;
  return jsonb_build_object('top', top);
end;
$$;
revoke execute on function public.hd_placar() from public;
grant execute on function public.hd_placar() to anon, authenticated;

notify pgrst, 'reload schema';
