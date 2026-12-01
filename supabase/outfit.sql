-- =====================================================================
-- bnhsz.com.br: SET OUTFIT (Minha conta) — pode rodar mais de uma vez sem problema.
-- Cada pessoa monta o próprio outfit, igual ao Tibia:
--   * male ou female (livre)
--   * 4 cores (cabeça, corpo, pernas, pés) com as 133 cores do Tibia (0 a 132)
--   * addon 1 e addon 2 só se tiver ganhado no site
-- Outfits:
--   livre     = todo mundo tem (Citizen, Hunter, Mage, Knight, Monk)
--   sub       = quem é sub do canal (inclui Pirate, Shaman, Norseman, Jester e Demon Hunter) (o site vê nas lives; vale por 35 dias depois da última vez)
--   conquista = ganha no site (as formas de ganhar vêm depois)
-- =====================================================================

-- 1) O outfit escolhido fica no perfil (só o banco mexe, pela função salvar_outfit)
alter table public.perfis add column if not exists outfit text not null default 'citizen';
alter table public.perfis add column if not exists outfit_sexo text not null default 'male';
alter table public.perfis add column if not exists outfit_cores integer[] not null default '{78,69,58,76}';
alter table public.perfis add column if not exists outfit_addons integer not null default 0;
alter table public.perfis add column if not exists sub_visto_em timestamptz;

-- 2) Lista de outfits do site
create table if not exists public.outfits (
  id text primary key,
  nome text not null,
  grupo text not null check (grupo in ('livre', 'sub', 'conquista')),
  ordem integer not null default 0
);
alter table public.outfits enable row level security;
revoke insert, update, delete on public.outfits from anon, authenticated;
grant select on public.outfits to anon, authenticated;
drop policy if exists "Ver os outfits" on public.outfits;
create policy "Ver os outfits" on public.outfits for select to anon, authenticated using (true);

insert into public.outfits (id, nome, grupo, ordem) values
  ('citizen', 'Citizen', 'livre', 1),
  ('hunter', 'Hunter', 'livre', 2),
  ('mage', 'Mage', 'livre', 3),
  ('knight', 'Knight', 'livre', 4),
  ('monk', 'Monk', 'livre', 5),
  ('barbarian', 'Barbarian', 'sub', 11),
  ('druid', 'Druid', 'sub', 12),
  ('nobleman', 'Nobleman', 'sub', 13),
  ('oriental', 'Oriental', 'sub', 14),
  ('summoner', 'Summoner', 'sub', 15),
  ('warrior', 'Warrior', 'sub', 16),
  ('wizard', 'Wizard', 'sub', 17),
  ('beggar', 'Beggar', 'sub', 18),
  ('assassin', 'Assassin', 'sub', 19),
  ('pirate', 'Pirate', 'sub', 21),
  ('shaman', 'Shaman', 'sub', 22),
  ('norseman', 'Norseman', 'sub', 23),
  ('nightmare', 'Nightmare', 'conquista', 24),
  ('jester', 'Jester', 'sub', 25),
  ('brotherhood', 'Brotherhood', 'conquista', 26),
  ('demonhunter', 'Demon Hunter', 'sub', 27),
  ('yalaharian', 'Yalaharian', 'conquista', 28),
  ('warmaster', 'Warmaster', 'conquista', 29),
  ('wayfarer', 'Wayfarer', 'conquista', 30)
on conflict (id) do update set nome = excluded.nome, grupo = excluded.grupo, ordem = excluded.ordem;

-- 3) Outfits e addons que cada pessoa ganhou no site
--    addons: 0 = nenhum, 1 = addon 1, 2 = addon 2, 3 = os dois (valem male e female)
--            4/8 = addon 1/2 só male, 16/32 = addon 1/2 só female (bau-twitch.sql: Ferumbras' Hat)
--    tem_outfit: true = ganhou o outfit em si (para os de conquista ou de sub)
create table if not exists public.perfil_outfits (
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  outfit text not null references public.outfits(id) on delete cascade,
  tem_outfit boolean not null default true,
  addons integer not null default 0 check (addons between 0 and 63),
  motivo text,
  ganho_em timestamptz not null default now(),
  primary key (perfil_id, outfit)
);
alter table public.perfil_outfits enable row level security;
revoke all on public.perfil_outfits from anon;
revoke insert, update, delete on public.perfil_outfits from authenticated;
grant select on public.perfil_outfits to authenticated;
drop policy if exists "Ver os proprios outfits" on public.perfil_outfits;
create policy "Ver os proprios outfits" on public.perfil_outfits
  for select to authenticated using (perfil_id = (select auth.uid()) or (select public.sou_admin()));

-- 4) A pessoa é sub? (visto numa live nos últimos 35 dias; o BNH conta como sub)
create or replace function public.eh_sub(p_perfil uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select sub_visto_em > now() - interval '35 days' from public.perfis where id = p_perfil), false)
      or exists (select 1 from public.admins where perfil_id = p_perfil);
$$;
revoke execute on function public.eh_sub(uuid) from public, anon, authenticated;

-- 5) O que eu tenho: sub ou não + outfits/addons ganhos
create or replace function public.meus_outfits()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'entrar'); end if;
  return jsonb_build_object(
    'ok', true,
    'sub', public.eh_sub(eu),
    'ganhos', coalesce((select jsonb_agg(jsonb_build_object('outfit', po.outfit, 'tem', po.tem_outfit, 'addons', po.addons))
                        from public.perfil_outfits po where po.perfil_id = eu), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.meus_outfits() from public, anon;
grant execute on function public.meus_outfits() to authenticated;

-- 6) Salvar o outfit: o banco confere se a pessoa pode usar o outfit e os addons
create or replace function public.salvar_outfit(p_outfit text, p_sexo text, p_cores integer[], p_addons integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  o public.outfits;
  po public.perfil_outfits;
  i integer;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;
  if p_sexo not in ('male', 'female') then return jsonb_build_object('ok', false, 'erro', 'Escolha male ou female.'); end if;
  if p_cores is null or array_length(p_cores, 1) <> 4 then return jsonb_build_object('ok', false, 'erro', 'Cores inválidas.'); end if;
  foreach i in array p_cores loop
    if i is null or i < 0 or i > 132 then return jsonb_build_object('ok', false, 'erro', 'Cores inválidas.'); end if;
  end loop;
  p_addons := coalesce(p_addons, 0);
  if p_addons < 0 or p_addons > 3 then return jsonb_build_object('ok', false, 'erro', 'Addon inválido.'); end if;

  select * into o from public.outfits where id = p_outfit;
  if not found then return jsonb_build_object('ok', false, 'erro', 'Esse outfit não existe.'); end if;
  select * into po from public.perfil_outfits where perfil_id = eu and outfit = p_outfit;

  if not (o.grupo = 'livre'
          or (o.grupo = 'sub' and public.eh_sub(eu))
          or coalesce(po.tem_outfit, false)) then
    return jsonb_build_object('ok', false, 'erro', case when o.grupo = 'sub' then 'Esse outfit é só para subs do canal.' else 'Você ainda não conquistou esse outfit.' end);
  end if;
  -- addons do sexo escolhido (1/2 valem nos dois; 4/8 só male; 16/32 só female)
  if (p_addons & ~((coalesce(po.addons, 0) & 3) | ((coalesce(po.addons, 0) >> (case when p_sexo = 'female' then 4 else 2 end)) & 3))) <> 0 then
    return jsonb_build_object('ok', false, 'erro', 'Você ainda não conquistou esse addon.');
  end if;

  update public.perfis
    set outfit = p_outfit, outfit_sexo = p_sexo, outfit_cores = p_cores, outfit_addons = p_addons
    where id = eu;
  return jsonb_build_object('ok', true);
end;
$$;
revoke execute on function public.salvar_outfit(text, text, integer[], integer) from public, anon;
grant execute on function public.salvar_outfit(text, text, integer[], integer) to authenticated;

-- 7) O aviso "estou assistindo" (o mesmo do hunts.sql) agora também guarda quem é sub
create or replace function public.registrar_assistindo(
  p_perfil uuid, p_live_id text, p_live_inicio timestamptz, p_sub boolean, p_falou boolean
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
  dia := to_char(coalesce(p_live_inicio, now()) at time zone 'America/Sao_Paulo', 'DD/MM');

  if a.minutos % c.minutos_por_bloco = 0 then
    -- Points (igual antes)
    ganho := c.points_por_bloco * (case when p_sub then c.multiplicador_sub else 1 end)
           + (case when a.falou_no_bloco then c.bonus_chat else 0 end);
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
    set minutos = a.minutos, points = a.points, falou_no_bloco = a.falou_no_bloco,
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

revoke execute on function public.registrar_assistindo(uuid, text, timestamptz, boolean, boolean) from public, anon, authenticated;
grant execute on function public.registrar_assistindo(uuid, text, timestamptz, boolean, boolean) to service_role;

-- =====================================================================
-- Para dar um outfit ou addon para alguém (exemplo; troque o login e o outfit):
--   insert into public.perfil_outfits (perfil_id, outfit, tem_outfit, addons, motivo)
--   select id, 'nightmare', true, 3, 'Presente do BNH' from public.perfis where twitch_login = 'login_da_pessoa'
--   on conflict (perfil_id, outfit) do update set tem_outfit = true, addons = public.perfil_outfits.addons | excluded.addons;
-- =====================================================================
