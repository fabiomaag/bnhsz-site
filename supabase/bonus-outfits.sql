-- =====================================================================
-- Bônus novos de Sub, Chat e Outfits completos + troca de addons nos baús + Jester nos drops (07/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Não apaga nada de ninguém (Points, EXP, Cash, inventário, histórico).
-- Precisa ter rodado antes: hunts.sql, outfit.sql, baus-loja.sql, inventario-outfits.sql,
-- extensao-bonus.sql e drops-twitch.sql.
--
-- O que muda (tudo calculado a cada 10 minutos de live, no mesmo lugar de sempre: registrar_assistindo):
--  * Sub: +30% de Points, +30% de EXP e +30% de Cash (antes: tudo em dobro).
--  * Falou no chat naqueles 10 min: +20% de Points, EXP e Cash (antes: +5 Points e +25% de EXP/Cash).
--  * Outfit completo (Addon 1 + Addon 2 aplicados na conta): bônus de Cash/EXP da tabela outfit_bonus.
--    Os percentuais SOMAM: ex. sub (30) + chat (20) + Warrior (2) = +52% de Cash naqueles 10 min.
--    As boosts (Loja e Boost de EXP do drop) continuam como antes: multiplicam por cima.
--  * Baús da Loja: Barbarian (Ferro -> Platina), Beggar (Platina -> Ferro), Shaman (Diamante -> Ouro),
--    Warrior (Ouro -> Diamante). Jester saiu do Baú de Diamante.
--  * Addons do Jester agora só nos drops do chat (chance bem baixa; o sorteio fica no servidor do site).
-- =====================================================================

-- 1) Percentuais de Sub e Chat (pra mudar depois: update public.assista_config set sub_pct = 30, chat_pct = 20 where id = 1;)
alter table public.assista_config add column if not exists sub_pct integer not null default 30;
alter table public.assista_config add column if not exists chat_pct integer not null default 20;

-- 2) Bônus de cada outfit completo
--    sexo vazio = vale com os 2 addons em qualquer sexo; 'female'/'male' = só com os 2 addons naquele sexo
--    (Mage Female +1% Cash; Mage Male com o Ferumbras' Hat: +10% Cash e +5% EXP (08/12). Summoner só Male por enquanto)
create table if not exists public.outfit_bonus (
  outfit text primary key references public.outfits(id) on delete cascade,
  sexo text check (sexo in ('male', 'female')),
  cash_pct numeric(5,2) not null default 0,
  exp_pct numeric(5,2) not null default 0,
  ordem integer not null default 0
);
alter table public.outfit_bonus enable row level security;
revoke insert, update, delete on public.outfit_bonus from anon, authenticated;
grant select on public.outfit_bonus to anon, authenticated;
-- 08/12: o mesmo outfit pode ter um bônus por sexo (Mage Male com o Ferumbras' Hat tem bônus próprio).
--        Troca a chave "um por outfit" por "um por outfit + sexo".
alter table public.outfit_bonus drop constraint if exists outfit_bonus_pkey;
create unique index if not exists outfit_bonus_outfit_sexo on public.outfit_bonus (outfit, (coalesce(sexo, '')));
drop policy if exists "Ver os bonus dos outfits" on public.outfit_bonus;
create policy "Ver os bonus dos outfits" on public.outfit_bonus for select to anon, authenticated using (true);

insert into public.outfit_bonus (outfit, sexo, cash_pct, exp_pct, ordem) values
  ('citizen',   null,     1, 0,    1),
  ('nobleman',  null,     1, 0,    2),
  ('knight',    null,     1, 0,    3),
  ('hunter',    null,     1, 0,    4),
  ('oriental',  null,     1, 0,    5),
  ('beggar',    null,     1, 0,    6),
  ('druid',     null,     1, 0,    7),
  ('mage',      'female', 1, 0,    8),
  ('mage',      'male',  10, 5,   17),  -- 08/12: Mage Male full (Ferumbras' Hat): +10% Cash e +5% EXP
  ('summoner',  'male',   1, 0,    9),
  ('wizard',    null,     1, 0.5, 10),
  ('shaman',    null,     1, 0.5, 11),
  ('pirate',    null,     1, 1,   12),
  ('barbarian', null,     1, 1,   13),
  ('assassin',  null,     2, 2,   14),
  ('warrior',   null,     2, 2,   15),
  ('jester',    null,     1, 0,   16)   -- Jester: +1% de Cash a cada 10 min (só Cash)
on conflict (outfit, (coalesce(sexo, ''))) do update set sexo = excluded.sexo, cash_pct = excluded.cash_pct, exp_pct = excluded.exp_pct, ordem = excluded.ordem;

-- 3) Quais outfits completos a pessoa tem e quanto dá (cada outfit conta UMA vez só: se tiver os 2 sexos completos, vale o maior)
--    Vale o que está APLICADO na conta (perfil_outfits). Perdeu um addon = o bônus some sozinho.
create or replace function public.bonus_outfits(p_perfil uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'cash', coalesce(sum(b.cash_pct), 0),
    'exp',  coalesce(sum(b.exp_pct), 0),
    'lista', coalesce(jsonb_agg(jsonb_build_object('outfit', b.outfit, 'nome', o.nome, 'sexo', b.sexo,
                                                   'cash', b.cash_pct, 'exp', b.exp_pct) order by b.ordem), '[]'::jsonb))
  from (
    select distinct on (b.outfit) b.*
    from public.outfit_bonus b
    join public.perfil_outfits po on po.outfit = b.outfit and po.perfil_id = p_perfil
    where case b.sexo
            when 'male'   then public.addons_do_sexo(po.addons, 'male') = 3
            when 'female' then public.addons_do_sexo(po.addons, 'female') = 3
            else public.addons_do_sexo(po.addons, 'male') = 3 or public.addons_do_sexo(po.addons, 'female') = 3
          end
    order by b.outfit, b.cash_pct + b.exp_pct desc
  ) b
  join public.outfits o on o.id = b.outfit;
$$;
revoke execute on function public.bonus_outfits(uuid) from public, anon, authenticated;

-- o site mostra os bônus ativos na Minha conta
create or replace function public.meus_bonus_outfits()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare eu uuid := (select auth.uid());
begin
  if eu is null then return jsonb_build_object('ok', false); end if;
  return public.bonus_outfits(eu) || jsonb_build_object('ok', true);
end;
$$;
revoke execute on function public.meus_bonus_outfits() from public, anon;
grant execute on function public.meus_bonus_outfits() to authenticated;

-- 4) O aviso "estou assistindo" com as regras novas (mesma assinatura: o servidor não muda nisso)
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
  pct_base numeric := 0;   -- sub + chat (vale pra Points, EXP e Cash)
  bo jsonb := '{"cash":0,"exp":0}'::jsonb;
  pct_exp numeric := 0;
  pct_cash numeric := 0;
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
    -- bônus de cada 10 min: os percentuais SOMAM (uma vez cada: sub, chat e cada outfit completo)
    pct_base := (case when p_sub then coalesce(c.sub_pct, 30) else 0 end)
              + (case when a.falou_no_bloco then coalesce(c.chat_pct, 20) else 0 end);
    bo := public.bonus_outfits(p_perfil);
    pct_exp  := pct_base + coalesce((bo->>'exp')::numeric, 0);
    pct_cash := pct_base + coalesce((bo->>'cash')::numeric, 0);

    -- Points: base x (1 + sub + chat) + extensão (outfits não mexem nos Points)
    ganho := round(c.points_por_bloco * (1 + pct_base / 100.0))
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
      ganho_exp  := round(h.exp_bloco  * (1 + pct_exp  / 100.0));
      ganho_cash := round(h.cash_bloco * (1 + pct_cash / 100.0));
    end if;
    -- boosts compradas na Loja / Boost de EXP do drop: multiplicam por cima e gastam 10 min de cada boost ativa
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
                            'bonus_pct', pct_base, 'bonus_exp_pct', pct_exp, 'bonus_cash_pct', pct_cash,
                            'exp', pf.exp, 'level', public.level_da_exp(pf.exp), 'cash', pf.gold_coins);
end;
$$;

revoke execute on function public.registrar_assistindo(uuid, text, timestamptz, boolean, boolean, boolean) from public, anon, authenticated;
grant execute on function public.registrar_assistindo(uuid, text, timestamptz, boolean, boolean, boolean) to service_role;

-- 5) Baús da Loja: troca de addons (Addon 1 e Addon 2 juntos). Só mexe nas linhas de addon; o resto fica igual.
update public.bau_premios set outfit = case
    when bau_id = 'ferro'    and outfit = 'barbarian' then 'beggar'
    when bau_id = 'platina'  and outfit = 'beggar'    then 'barbarian'
    when bau_id = 'ouro'     and outfit = 'warrior'   then 'shaman'
    when bau_id = 'diamante' and outfit = 'shaman'    then 'warrior'
  end
  where tipo = 'addon' and (
       (bau_id = 'ferro'    and outfit = 'barbarian')
    or (bau_id = 'platina'  and outfit = 'beggar')
    or (bau_id = 'ouro'     and outfit = 'warrior')
    or (bau_id = 'diamante' and outfit = 'shaman'));
-- Jester sai do Baú de Diamante. Os 2% que eram dele voltam pro Cash pequeno (43,5% -> 45,5%, igual aos outros baús),
-- pra o baú continuar somando 100%.
delete from public.bau_premios where bau_id = 'diamante' and tipo = 'addon' and outfit = 'jester';
update public.bau_premios set chance = 455 where bau_id = 'diamante' and ordem = 1 and tipo = 'gold_coins';

-- 6) Drops do chat: agora pode cair Addon 1 ou Addon 2 do Jester (vale male e female)
create or replace function public.item_de_drop(p_item text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_item = 'boost-exp'
      or p_item in ('addon-1-jester', 'addon-2-jester')
      or p_item ~ '^(bau|chave)-(madeira|pedra|bronze|ferro|prata|ouro|platina|diamante)$';
$$;

-- Pra conferir:
--   select bau_id, sum(chance) from public.bau_premios group by 1 order by 1;          -- todos 1000
--   select bau_id, outfit, addon, chance from public.bau_premios where tipo = 'addon' order by bau_id, ordem;
--   select p.nome, public.bonus_outfits(p.id) from public.perfis p limit 20;           -- bônus de cada um
