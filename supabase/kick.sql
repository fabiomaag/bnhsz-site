-- =====================================================================
-- 21/12: FARM NA KICK (kick.com/bnhsz)
-- Quem assiste na Kick também ganha Points, EXP e Cash, SEPARADO da Twitch:
-- quem está com as duas lives abertas ganha nas duas (em dobro).
--
-- Regras da Kick (a cada 10 min de live na Kick):
--  * 10 Points (assista_config.kick_points_por_bloco)
--  * EXP e Cash da hunt escolhida, iguais aos da Twitch (bônus de outfits/auras valem igual)
--  * Sub na Kick: +50% (kick_sub_pct; 60% desde 24/12, ver kick-bonus-60-40.sql)      Falou no chat da Kick naqueles 10 min: +50% (kick_chat_pct; 40% desde 24/12, ver kick-bonus-60-40.sql)
--    Os percentuais somam, igual na Twitch (sub que fala = +100%).
--  * Boosts da Loja multiplicam por cima e gastam o tempo delas também na Kick.
--  * A extensão não dá o +1 Point na Kick (ela só serve pra saber que a pessoa está com a live da Kick aberta).
--
-- O tempo da Kick fica numa tabela só dela (assistido_kick): NÃO soma nas horas da Twitch
-- (Baús Diário/Semanal/Mensal, emblemas de horas, divulgação). Os baús da Kick vão usar essa tabela.
--
-- Pode rodar mais de uma vez.
-- =====================================================================

-- 1) Conta da Kick ligada na conta do site
alter table public.perfis add column if not exists kick_id bigint;
alter table public.perfis add column if not exists kick_login text;
alter table public.perfis add column if not exists kick_ligado_em timestamptz;
create unique index if not exists perfis_kick_id_unico on public.perfis (kick_id) where kick_id is not null;

-- 2) Regras da Kick (pra mudar depois: update public.assista_config set kick_sub_pct = 50 where id = 1;)
alter table public.assista_config add column if not exists kick_points_por_bloco integer not null default 10;
alter table public.assista_config add column if not exists kick_sub_pct integer not null default 50;
alter table public.assista_config add column if not exists kick_chat_pct integer not null default 50;

-- 3) Tempo assistido na Kick: uma linha por pessoa por live da Kick
create table if not exists public.assistido_kick (
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  live_id text not null,
  live_inicio timestamptz,
  minutos integer not null default 0,
  points integer not null default 0,
  exp bigint not null default 0,
  cash bigint not null default 0,
  falou_no_bloco boolean not null default false,
  ultimo_aviso timestamptz,
  extrato_id bigint references public.extrato(id) on delete set null,
  primary key (perfil_id, live_id)
);
create index if not exists assistido_kick_live_idx on public.assistido_kick (live_id, minutos desc);
alter table public.assistido_kick enable row level security;
revoke insert, update, delete on public.assistido_kick from anon, authenticated;
drop policy if exists "Ver o proprio tempo na Kick" on public.assistido_kick;
create policy "Ver o proprio tempo na Kick" on public.assistido_kick
  for select to authenticated using (perfil_id = (select auth.uid()));

-- 4) O servidor avisa "essa pessoa está na live da Kick" de 5 em 5 min (mesma ideia da registrar_assistindo)
create or replace function public.registrar_assistindo_kick(
  p_perfil uuid, p_live_id text, p_live_inicio timestamptz, p_sub boolean, p_falou boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.assista_config;
  a public.assistido_kick;
  h public.hunts;
  ganho integer := 0;
  ganho_exp integer := 0;
  ganho_cash integer := 0;
  lv integer;
  pf record;
  dia text;
  tempo text;
  boost_exp integer := 0;
  boost_cash integer := 0;
  pct_base numeric := 0;
  bo jsonb := '{"cash":0,"exp":0}'::jsonb;
  pct_exp numeric := 0;
  pct_cash numeric := 0;
begin
  select * into c from public.assista_config where id = 1;

  insert into public.assistido_kick (perfil_id, live_id, live_inicio)
    values (p_perfil, p_live_id, p_live_inicio)
    on conflict (perfil_id, live_id) do nothing;

  select * into a from public.assistido_kick
    where perfil_id = p_perfil and live_id = p_live_id for update;

  -- trava contra trapaça: no máximo um aviso a cada 4min30s
  if a.ultimo_aviso is not null and now() - a.ultimo_aviso < interval '4 minutes 30 seconds' then
    return jsonb_build_object('contou', false, 'motivo', 'cedo', 'minutos', a.minutos, 'points_live', a.points);
  end if;

  a.minutos := a.minutos + 5;
  a.falou_no_bloco := a.falou_no_bloco or coalesce(p_falou, false);
  dia := to_char(coalesce(p_live_inicio, now()) at time zone 'America/Sao_Paulo', 'DD/MM');

  if a.minutos % c.minutos_por_bloco = 0 then
    pct_base := (case when p_sub then coalesce(c.kick_sub_pct, 50) else 0 end)
              + (case when a.falou_no_bloco then coalesce(c.kick_chat_pct, 50) else 0 end);
    bo := public.bonus_outfits(p_perfil);
    pct_exp  := pct_base + coalesce((bo->>'exp')::numeric, 0);
    pct_cash := pct_base + coalesce((bo->>'cash')::numeric, 0);

    ganho := round(coalesce(c.kick_points_por_bloco, 10) * (1 + pct_base / 100.0));
    a.points := a.points + ganho;

    select exp, hunt_id into pf from public.perfis where id = p_perfil for update;
    lv := public.level_da_exp(pf.exp);
    select * into h from public.hunts where id = pf.hunt_id and level_min <= lv;
    if not found then
      select * into h from public.hunts where level_min <= lv order by level_min desc, id desc limit 1;
    end if;
    if found then
      ganho_exp  := round(h.exp_bloco  * (1 + pct_exp  / 100.0));
      ganho_cash := round(h.cash_bloco * (1 + pct_cash / 100.0));
    end if;
    select coalesce(sum(lb.pct) filter (where lb.tipo = 'exp'), 0),
           coalesce(sum(lb.pct) filter (where lb.tipo = 'cash'), 0)
      into boost_exp, boost_cash
      from public.boosts_ativos ba join public.loja_boosts lb on lb.id = ba.boost_id
      where ba.perfil_id = p_perfil and ba.minutos_restantes > 0;
    ganho_exp  := round(ganho_exp  * (1 + boost_exp  / 100.0));
    ganho_cash := round(ganho_cash * (1 + boost_cash / 100.0));
    update public.boosts_ativos
      set minutos_restantes = greatest(0, minutos_restantes - c.minutos_por_bloco), atualizado_em = now()
      where perfil_id = p_perfil and minutos_restantes > 0;

    a.falou_no_bloco := false;
    a.exp := a.exp + ganho_exp;
    a.cash := a.cash + ganho_cash;

    update public.perfis
      set points = points + ganho, exp = exp + ganho_exp, gold_coins = gold_coins + ganho_cash
      where id = p_perfil;

    -- no extrato: UMA linha por live da Kick, separada da linha da Twitch
    tempo := case when a.minutos >= 60
                  then (a.minutos / 60) || 'h' || case when a.minutos % 60 > 0 then lpad((a.minutos % 60)::text, 2, '0') else '' end
                  else a.minutos || ' min' end;
    if a.extrato_id is null then
      insert into public.extrato (perfil_id, moeda, quantidade, cash, exp, motivo)
        values (p_perfil, 'points', ganho, ganho_cash, ganho_exp, 'Live na Kick de ' || dia || ' (' || tempo || ' assistidos)')
        returning id into a.extrato_id;
    else
      update public.extrato
        set quantidade = quantidade + ganho,
            cash = coalesce(cash, 0) + ganho_cash,
            exp = coalesce(exp, 0) + ganho_exp,
            motivo = 'Live na Kick de ' || dia || ' (' || tempo || ' assistidos)'
        where id = a.extrato_id;
    end if;
  end if;

  update public.assistido_kick
    set minutos = a.minutos, points = a.points, falou_no_bloco = a.falou_no_bloco,
        exp = a.exp, cash = a.cash, ultimo_aviso = now(), extrato_id = a.extrato_id
    where perfil_id = p_perfil and live_id = p_live_id;

  select points, exp, gold_coins into pf from public.perfis where id = p_perfil;
  return jsonb_build_object('contou', true, 'minutos', a.minutos, 'points_live', a.points,
                            'ganho', ganho, 'ganho_exp', ganho_exp, 'ganho_cash', ganho_cash, 'sub', p_sub,
                            'bonus_pct', pct_base, 'saldo', pf.points);
end;
$$;
revoke execute on function public.registrar_assistindo_kick(uuid, text, timestamptz, boolean, boolean) from public, anon, authenticated;
grant execute on function public.registrar_assistindo_kick(uuid, text, timestamptz, boolean, boolean) to service_role;

-- 5) Em lote (até 25 por pedido, igual à da Twitch: poupa os logs do Supabase grátis)
create or replace function public.registrar_assistindo_kick_lote(
  p_live_id text, p_live_inicio timestamptz, p_lista jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  x jsonb;
  r jsonb;
  saida jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(p_lista) is distinct from 'array' then return saida; end if;
  for x in select value from jsonb_array_elements(p_lista) limit 50 loop
    begin
      r := public.registrar_assistindo_kick(
        (x->>'p')::uuid, p_live_id, p_live_inicio,
        coalesce((x->>'sub')::boolean, false), coalesce((x->>'falou')::boolean, false)
      );
      saida := saida || jsonb_build_array(jsonb_build_object('p', x->>'p', 'ok', true, 'r', r));
    exception when others then
      saida := saida || jsonb_build_array(jsonb_build_object('p', x->>'p', 'ok', false, 'erro', sqlerrm));
    end;
  end loop;
  return saida;
end;
$$;
revoke execute on function public.registrar_assistindo_kick_lote(text, timestamptz, jsonb) from public, anon, authenticated;
grant execute on function public.registrar_assistindo_kick_lote(text, timestamptz, jsonb) to service_role;

-- 6) Ligar a conta da Kick (o servidor chama depois que a pessoa entra na Kick e autoriza)
--    Uma conta da Kick só pode estar ligada a UMA conta do site.
create or replace function public.ligar_kick(p_perfil uuid, p_kick_id bigint, p_kick_login text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.perfis where kick_id = p_kick_id and id <> p_perfil) then
    return jsonb_build_object('ok', false, 'erro', 'outra_conta');
  end if;
  update public.perfis set kick_id = p_kick_id, kick_login = p_kick_login, kick_ligado_em = now() where id = p_perfil;
  if not found then return jsonb_build_object('ok', false, 'erro', 'sem_conta'); end if;
  return jsonb_build_object('ok', true);
end;
$$;
revoke execute on function public.ligar_kick(uuid, bigint, text) from public, anon, authenticated;
grant execute on function public.ligar_kick(uuid, bigint, text) to service_role;

-- 7) A pessoa desliga a Kick da conta dela (botão no site)
create or replace function public.desligar_kick()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare eu uuid := (select auth.uid());
begin
  if eu is null then return jsonb_build_object('ok', false); end if;
  update public.perfis set kick_id = null, kick_login = null, kick_ligado_em = null where id = eu;
  return jsonb_build_object('ok', true);
end;
$$;
revoke execute on function public.desligar_kick() from public, anon;
grant execute on function public.desligar_kick() to authenticated;

notify pgrst, 'reload schema';
