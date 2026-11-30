-- ===== Level da conta + Hunts =====
-- Pode rodar várias vezes sem problema.
-- A cada 10 minutos de live assistida, além dos Points, a conta ganha
-- EXP e Cash da hunt que a pessoa escolheu na "Minha conta".
-- O level segue a tabela de experiência do Tibia (tibiawiki.com.br/wiki/Tabela_de_Experiência).
-- A conta começa no level 0 e vai pro level 1 assim que ganha a primeira EXP.
-- Tudo é creditado SÓ pelo servidor do site (ninguém consegue se dar EXP ou Cash pelo navegador).
-- Ritmo escolhido pelo BNH (30/11/2026), sempre na melhor hunt liberada:
--   level 8 em ~2h de live, 20 em 6h, 50 em 30h, 100 em 100h, 200 em 200h.
-- Pra mudar os números de uma hunt depois, é só mudar na tabela hunts.

-- 1) EXP e hunt escolhida ficam na conta
alter table public.perfis add column if not exists exp bigint not null default 0;
alter table public.perfis add column if not exists hunt_id integer not null default 1;
alter table public.perfis add column if not exists gold_coins bigint not null default 0;

-- 2) As hunts
create table if not exists public.hunts (
  id integer primary key,
  faixa text not null,
  nome text not null,
  sprites text not null,          -- nomes dos desenhos dos monstros, separados por vírgula
  level_min integer not null,
  exp_bloco integer not null,     -- EXP a cada 10 minutos
  cash_bloco integer not null     -- Cash a cada 10 minutos
);

insert into public.hunts (id, faixa, nome, sprites, level_min, exp_bloco, cash_bloco) values
  ( 1, 'Level 0 a 8',     'Rat e Cave Rat',                                   'rat,cave-rat',                                        0,  280, 1000),
  ( 2, 'Level 0 a 8',     'Snake, Bug e Spider',                              'snake,bug,spider',                                    3,  330, 1150),
  ( 3, 'Level 0 a 8',     'Troll, Orc e Minotaur',                            'troll,orc,minotaur',                                  6,  370, 1350),
  ( 4, 'Level 8 a 20',    'Orc Spearman, Orc Warrior e Orc Berserker',        'orc-spearman,orc-warrior,orc-berserker',              8,  3400, 1550),
  ( 5, 'Level 8 a 20',    'Minotaur, Minotaur Archer, Guard e Mage',          'minotaur,minotaur-archer,minotaur-guard,minotaur-mage', 12, 3900, 1750),
  ( 6, 'Level 8 a 20',    'Dwarf, Dwarf Soldier e Dwarf Guard',               'dwarf,dwarf-soldier,dwarf-guard',                    16,  4500, 2000),
  ( 7, 'Level 20 a 50',   'Cyclops, Cyclops Drone e Cyclops Smith',           'cyclops,cyclops-drone,cyclops-smith',                20,  10000, 2250),
  ( 8, 'Level 20 a 50',   'Stonerefiner',                                     'stonerefiner',                                       30,  11500, 2550),
  ( 9, 'Level 20 a 50',   'Dragon',                                           'dragon',                                             40,  13500, 2900),
  (10, 'Level 50 a 100',  'Adept, Acolyte e Enlightened of the Cult',         'adept-of-the-cult,acolyte-of-the-cult,enlightened-of-the-cult', 50, 27500, 3250),
  (11, 'Level 50 a 100',  'Ghoul, Mummy, Vampire e Stalker',                  'ghoul,mummy,vampire,stalker',                        65,  31500, 3700),
  (12, 'Level 50 a 100',  'Larva, Scarab e Ancient Scarab',                   'larva,scarab,ancient-scarab',                        80,  36000, 4150),
  (13, 'Level 100 a 200', 'Dragon e Dragon Lord',                             'dragon,dragon-lord',                                100,  158000, 4700),
  (14, 'Level 100 a 200', 'Lizard Chosen',                                    'lizard-chosen',                                     130, 182000, 5300),
  (15, 'Level 100 a 200', 'Hero, Renegade Knight, Cult Believer e Vicious Squire', 'hero,renegade-knight,cult-believer,vicious-squire', 165, 209000, 6000)
on conflict (id) do update set
  faixa = excluded.faixa, nome = excluded.nome, sprites = excluded.sprites,
  level_min = excluded.level_min, exp_bloco = excluded.exp_bloco, cash_bloco = excluded.cash_bloco;

alter table public.hunts enable row level security;
grant select on public.hunts to anon, authenticated;
revoke insert, update, delete on public.hunts from anon, authenticated;
drop policy if exists "Ver as hunts" on public.hunts;
create policy "Ver as hunts" on public.hunts for select to anon, authenticated using (true);

-- Bônus da hunt (decidido pelo BNH em 30/11/2026):
--   sub ganha EXP e Cash em dobro; quem mandou mensagem no chat nesses 10 min ganha +25%.
--   (os dois juntos: dobro e mais 25%)
alter table public.assista_config add column if not exists multiplicador_sub_hunt integer not null default 2;
alter table public.assista_config add column if not exists bonus_chat_hunt_pct integer not null default 25;
update public.assista_config set multiplicador_sub_hunt = 2, bonus_chat_hunt_pct = 25 where id = 1;

-- o que cada live rendeu de EXP e Cash (pra linha do extrato)
alter table public.assistido add column if not exists exp bigint not null default 0;
alter table public.assistido add column if not exists cash bigint not null default 0;
alter table public.assistido add column if not exists extrato_cash_id bigint references public.extrato(id) on delete set null;

-- extrato: cada live vira UMA linha que vai somando Points, Cash, EXP e minutos (pedido em 30/11/2026)
alter table public.extrato add column if not exists cash bigint;
alter table public.extrato add column if not exists exp bigint;

-- 3) Level a partir da EXP (tabela do Tibia: level L precisa de 50/3 × ((L-1)³ − 3(L-1)² + 8(L-1)) de EXP)
create or replace function public.level_da_exp(p_exp bigint)
returns integer
language plpgsql
immutable
set search_path = ''
as $$
declare l integer := 1; k bigint;
begin
  if p_exp is null or p_exp <= 0 then return 0; end if;
  loop
    k := l; -- EXP do próximo level (l+1)
    exit when (50 * k * k * k - 150 * k * k + 400 * k) / 3 > p_exp;
    l := l + 1;
  end loop;
  return l;
end;
$$;
grant execute on function public.level_da_exp(bigint) to anon, authenticated;

-- 4) Escolher a hunt (a pessoa só consegue escolher se já tiver o level)
create or replace function public.escolher_hunt(p_hunt integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  h public.hunts;
  lv integer;
begin
  if eu is null then raise exception 'Entre com a Twitch primeiro.'; end if;
  select * into h from public.hunts where id = p_hunt;
  if not found then raise exception 'Hunt não encontrada.'; end if;
  select public.level_da_exp(exp) into lv from public.perfis where id = eu;
  if lv is null then raise exception 'Conta não encontrada.'; end if;
  if lv < h.level_min then raise exception 'Level baixo pra essa hunt.'; end if;
  update public.perfis set hunt_id = p_hunt where id = eu;
  return jsonb_build_object('hunt_id', p_hunt, 'level', lv);
end;
$$;
revoke execute on function public.escolher_hunt(integer) from public, anon;
grant execute on function public.escolher_hunt(integer) to authenticated;

-- 4b) Boosts da Loja (aba Leveling): mais EXP ou mais Cash durante as PRÓXIMAS 10 HORAS DE LIVE
--     do BNH (decidido em 30/11/2026). O tempo corre enquanto a live estiver aberta, assistindo ou não.
--     Fora da live o tempo fica parado. Dá pra ter as 4 ativas juntas: as porcentagens somam
--     (EXP 50% + EXP 100% = +150% de EXP). Comprar de novo uma boost ativa soma mais 10 horas nela.
--     Pra mudar preço ou porcentagem: troque os números aqui e rode o arquivo de novo.
create table if not exists public.loja_boosts (
  id text primary key,
  nome text not null,
  tipo text not null check (tipo in ('exp','cash')),
  pct integer not null check (pct > 0),
  moeda text not null check (moeda in ('gold_coins','rubini_coins')),
  preco bigint not null check (preco > 0),
  horas integer not null default 10 check (horas > 0),
  ordem integer not null default 0,
  ativo boolean not null default true
);
insert into public.loja_boosts (id, nome, tipo, pct, moeda, preco, horas, ordem, ativo) values
  ('exp-50',   'Boost Experiência 50%',  'exp',   50, 'gold_coins',   1000000, 10, 1, true),
  ('exp-100',  'Boost Experiência 100%', 'exp',  100, 'gold_coins',   2000000, 10, 2, true),
  ('cash-50',  'Boost Cash 50%',         'cash',  50, 'rubini_coins',       5, 10, 3, true),
  ('cash-100', 'Boost Cash 100%',        'cash', 100, 'rubini_coins',      10, 10, 4, true)
on conflict (id) do update set
  nome = excluded.nome, tipo = excluded.tipo, pct = excluded.pct, moeda = excluded.moeda,
  preco = excluded.preco, horas = excluded.horas, ordem = excluded.ordem, ativo = excluded.ativo;
alter table public.loja_boosts enable row level security;
revoke insert, update, delete on public.loja_boosts from anon, authenticated;
grant select on public.loja_boosts to anon, authenticated;
drop policy if exists "Ver as boosts" on public.loja_boosts;
create policy "Ver as boosts" on public.loja_boosts for select to anon, authenticated using (ativo);

-- "relógio de live": quanto tempo de live o BNH já fez no total (em minutos).
-- Cada live começa no horário da Twitch e vai até o último aviso da extensão de alguém assistindo.
create table if not exists public.lives (
  live_id text primary key,
  inicio timestamptz not null,
  ultimo_visto timestamptz not null
);
alter table public.lives enable row level security;
revoke all on public.lives from anon, authenticated;

create or replace function public.relogio_live()
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(extract(epoch from (
           case when l.ultimo_visto > now() - interval '7 minutes' then now() else l.ultimo_visto end
           - l.inicio)) / 60), 0)
  from public.lives l;
$$;
revoke execute on function public.relogio_live() from public, anon;

-- boosts de cada pessoa: vale até o relógio de live chegar em fim_relogio
create table if not exists public.boosts_ativos (
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  boost_id text not null references public.loja_boosts(id) on delete cascade,
  fim_relogio numeric not null default 0,
  atualizado_em timestamptz not null default now(),
  primary key (perfil_id, boost_id)
);
alter table public.boosts_ativos add column if not exists fim_relogio numeric not null default 0;
alter table public.boosts_ativos drop column if exists minutos_restantes;
alter table public.boosts_ativos enable row level security;
revoke all on public.boosts_ativos from anon, authenticated;

-- minhas boosts ligadas e quantos minutos de live ainda faltam em cada uma
create or replace function public.minhas_boosts()
returns table (boost_id text, minutos_restantes integer)
language sql
stable
security definer
set search_path = ''
as $$
  select ba.boost_id, ceil(ba.fim_relogio - r.agora)::integer
  from public.boosts_ativos ba, (select public.relogio_live() as agora) r
  where ba.perfil_id = (select auth.uid()) and ba.fim_relogio > r.agora;
$$;
revoke execute on function public.minhas_boosts() from public, anon;
grant execute on function public.minhas_boosts() to authenticated;

-- comprar uma boost: confere o saldo, desconta e liga a boost (ou soma mais 10h)
create or replace function public.comprar_boost(p_boost text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  b public.loja_boosts;
  pf record;
  resta integer;
  agora numeric := public.relogio_live();
begin
  if eu is null then raise exception 'Entre com a Twitch primeiro'; end if;
  select * into b from public.loja_boosts where id = p_boost and ativo;
  if b.id is null then raise exception 'Essa boost não está à venda'; end if;
  select gold_coins, rubini_coins into pf from public.perfis where id = eu for update;
  if not found then raise exception 'Conta não encontrada'; end if;

  if b.moeda = 'gold_coins' then
    if pf.gold_coins < b.preco then raise exception 'Cash insuficiente'; end if;
    update public.perfis set gold_coins = gold_coins - b.preco where id = eu;
  else
    if pf.rubini_coins < b.preco then raise exception 'Rubini Coins insuficientes'; end if;
    update public.perfis set rubini_coins = rubini_coins - b.preco where id = eu;
  end if;

  insert into public.extrato (perfil_id, moeda, quantidade, motivo)
    values (eu, b.moeda, -b.preco, 'Loja: ' || b.nome || ' (' || b.horas || 'h de live)');

  insert into public.boosts_ativos (perfil_id, boost_id, fim_relogio, atualizado_em)
    values (eu, b.id, agora + b.horas * 60, now())
    on conflict (perfil_id, boost_id) do update
      set fim_relogio = greatest(public.boosts_ativos.fim_relogio, agora) + b.horas * 60,
          atualizado_em = now()
    returning ceil(fim_relogio - agora)::integer into resta;

  select gold_coins, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object('boost', b.id, 'minutos_restantes', resta,
                            'gold_coins', pf.gold_coins, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.comprar_boost(text) from public, anon;
grant execute on function public.comprar_boost(text) to authenticated;

-- 5) O aviso "estou assistindo" (mesmo de antes) agora também dá EXP e Cash da hunt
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

  -- relógio de live (pras boosts): marca que a live está aberta agora
  if p_live_id is not null then
    insert into public.lives (live_id, inicio, ultimo_visto)
      values (p_live_id, coalesce(p_live_inicio, now()), now())
      on conflict (live_id) do update set ultimo_visto = greatest(public.lives.ultimo_visto, now());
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
    -- boosts compradas na Loja (ainda dentro das 10h de live): somam % de EXP e de Cash
    select coalesce(sum(lb.pct) filter (where lb.tipo = 'exp'), 0),
           coalesce(sum(lb.pct) filter (where lb.tipo = 'cash'), 0)
      into boost_exp, boost_cash
      from public.boosts_ativos ba join public.loja_boosts lb on lb.id = ba.boost_id
      where ba.perfil_id = p_perfil and ba.fim_relogio > public.relogio_live();
    ganho_exp  := round(ganho_exp  * (1 + boost_exp  / 100.0));
    ganho_cash := round(ganho_cash * (1 + boost_cash / 100.0));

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

-- ninguém pelo site pode chamar isso, só o servidor (com a chave secreta)
revoke execute on function public.registrar_assistindo(uuid, text, timestamptz, boolean, boolean) from public, anon, authenticated;
grant execute on function public.registrar_assistindo(uuid, text, timestamptz, boolean, boolean) to service_role;

notify pgrst, 'reload schema';

-- Obs.: a tabela perfis já não deixa ninguém mudar nada pelo site (só ler).
-- A hunt só muda pela função escolher_hunt, e EXP/Cash só pelo servidor.
