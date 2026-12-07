-- ATENÇÃO (07/12/2026): registrar_assistindo foi trocada em bonus-outfits.sql (sub +30%, chat +20%, outfits).
-- Se rodar este arquivo de novo, rode bonus-outfits.sql depois.
-- ===== Bônus da extensão: +1 Point a cada 10 min pra quem está com a extensão ligada =====
-- 05/12/2026. Pode rodar várias vezes sem problema.
-- RODE ISTO ANTES de publicar o site novo (o servidor novo manda a informação "extensão ligada").
-- O tempo continua contando pelo chat da Twitch; a extensão só soma o bônus.
-- Pra mudar o bônus depois: update public.assista_config set bonus_extensao = 2 where id = 1;

alter table public.assista_config add column if not exists bonus_extensao integer not null default 1;
alter table public.assistido add column if not exists ext_no_bloco boolean not null default false;

-- a versão antiga (sem a extensão) sai, pra não ficarem duas iguais
drop function if exists public.registrar_assistindo(uuid, text, timestamptz, boolean, boolean);

create or replace function public.registrar_assistindo(
  p_perfil uuid, p_live_id text, p_live_inicio timestamptz, p_sub boolean, p_falou boolean,
  p_extensao boolean default false
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.assista_config;
  a public.assistido;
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
begin
  select * into c from public.assista_config where id = 1;

  -- guarda que a pessoa é sub (libera os outfits de sub por 35 dias; ver outfit.sql)
  if p_sub then
    update public.perfis set sub_visto_em = now() where id = p_perfil;
  end if;

  insert into public.assistido (perfil_id, live_id, live_inicio)
    values (p_perfil, p_live_id, p_live_inicio)
    on conflict (perfil_id, live_id) do nothing;

  select * into a from public.assistido
    where perfil_id = p_perfil and live_id = p_live_id for update;

  -- trava contra trapaça: no máximo um aviso a cada 4min30s, não importa quantas abas
  if a.ultimo_aviso is not null and now() - a.ultimo_aviso < interval '4 minutes 30 seconds' then
    return jsonb_build_object('contou', false, 'motivo', 'cedo', 'minutos', a.minutos, 'points_live', a.points);
  end if;

  a.minutos := a.minutos + 5;
  a.falou_no_bloco := a.falou_no_bloco or coalesce(p_falou, false);
  a.ext_no_bloco := a.ext_no_bloco or coalesce(p_extensao, false);
  dia := to_char(coalesce(p_live_inicio, now()) at time zone 'America/Sao_Paulo', 'DD/MM');

  if a.minutos % c.minutos_por_bloco = 0 then
    -- Points (igual antes)
    ganho := c.points_por_bloco * (case when p_sub then c.multiplicador_sub else 1 end)
           + (case when a.falou_no_bloco then c.bonus_chat else 0 end)
           + (case when a.ext_no_bloco then coalesce(c.bonus_extensao, 0) else 0 end);
    a.points := a.points + ganho;

    -- EXP e Cash da hunt escolhida (se o level não der, usa a melhor hunt que der)
    select exp, hunt_id into pf from public.perfis where id = p_perfil for update;
    lv := public.level_da_exp(pf.exp);
    select * into h from public.hunts where id = pf.hunt_id and level_min <= lv;
    if not found then
      select * into h from public.hunts where level_min <= lv order by level_min desc, id desc limit 1;
    end if;
    if found then
      ganho_exp  := round(h.exp_bloco  * (case when p_sub then coalesce(c.multiplicador_sub_hunt, 1) else 1 end)
                    * (case when a.falou_no_bloco then 1 + coalesce(c.bonus_chat_hunt_pct, 0) / 100.0 else 1 end));
      ganho_cash := round(h.cash_bloco * (case when p_sub then coalesce(c.multiplicador_sub_hunt, 1) else 1 end)
                    * (case when a.falou_no_bloco then 1 + coalesce(c.bonus_chat_hunt_pct, 0) / 100.0 else 1 end));
    end if;
    -- boosts compradas na Loja: somam % de EXP e de Cash e gastam 10 min de cada boost ativa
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
    a.ext_no_bloco := false;
    a.exp := a.exp + ganho_exp;
    a.cash := a.cash + ganho_cash;

    update public.perfis
      set points = points + ganho, exp = exp + ganho_exp, gold_coins = gold_coins + ganho_cash
      where id = p_perfil;

    -- no extrato: UMA linha por live, que vai somando Points, Cash, EXP e minutos a cada 10 min
    tempo := case when a.minutos >= 60
                  then (a.minutos / 60) || 'h' || case when a.minutos % 60 > 0 then lpad((a.minutos % 60)::text, 2, '0') else '' end
                  else a.minutos || ' min' end;
    if a.extrato_id is null then
      insert into public.extrato (perfil_id, moeda, quantidade, cash, exp, motivo)
        values (p_perfil, 'points', ganho, ganho_cash, ganho_exp, 'Live de ' || dia || ' (' || tempo || ' assistidos)')
        returning id into a.extrato_id;
    else
      update public.extrato
        set quantidade = quantidade + ganho,
            cash = coalesce(cash, 0) + ganho_cash,
            exp = coalesce(exp, 0) + ganho_exp,
            motivo = 'Live de ' || dia || ' (' || tempo || ' assistidos)'
        where id = a.extrato_id;
    end if;
    -- se essa live já tinha uma linha separada de Cash (versão antiga), junta tudo na mesma linha
    if a.extrato_cash_id is not null then
      update public.extrato e
        set cash = coalesce(e.cash, 0) + coalesce((select x.quantidade from public.extrato x where x.id = a.extrato_cash_id), 0)
        where e.id = a.extrato_id;
      delete from public.extrato where id = a.extrato_cash_id;
      a.extrato_cash_id := null;
    end if;
  end if;

  update public.assistido
    set minutos = a.minutos, points = a.points, falou_no_bloco = a.falou_no_bloco, ext_no_bloco = a.ext_no_bloco,
        exp = a.exp, cash = a.cash,
        ultimo_aviso = now(), extrato_id = a.extrato_id, extrato_cash_id = a.extrato_cash_id
    where perfil_id = p_perfil and live_id = p_live_id;

  select points, exp, gold_coins into pf from public.perfis where id = p_perfil;

  return jsonb_build_object('contou', true, 'minutos', a.minutos, 'points_live', a.points,
                            'ganho', ganho, 'saldo', pf.points, 'sub', p_sub,
                            'ganho_exp', ganho_exp, 'ganho_cash', ganho_cash,
                            'boost_exp', boost_exp, 'boost_cash', boost_cash,
                            'exp', pf.exp, 'level', public.level_da_exp(pf.exp), 'cash', pf.gold_coins);
end;
$$;

revoke execute on function public.registrar_assistindo(uuid, text, timestamptz, boolean, boolean, boolean) from public, anon, authenticated;
grant execute on function public.registrar_assistindo(uuid, text, timestamptz, boolean, boolean, boolean) to service_role;
