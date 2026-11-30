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
begin
  select * into c from public.assista_config where id = 1;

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
                            'exp', pf.exp, 'level', public.level_da_exp(pf.exp), 'cash', pf.gold_coins);
end;
$$;

-- ninguém pelo site pode chamar isso, só o servidor (com a chave secreta)
revoke execute on function public.registrar_assistindo(uuid, text, timestamptz, boolean, boolean) from public, anon, authenticated;
grant execute on function public.registrar_assistindo(uuid, text, timestamptz, boolean, boolean) to service_role;

-- Obs.: a tabela perfis já não deixa ninguém mudar nada pelo site (só ler).
-- A hunt só muda pela função escolher_hunt, e EXP/Cash só pelo servidor.
