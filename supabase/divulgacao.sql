-- =====================================================================
-- DIVULGAÇÃO (12/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema: não apaga indicações nem prêmios já entregues.
-- Precisa ter rodado antes: baus-raridade-premios.sql, auras-baus-loja.sql, inventario-outfits.sql,
-- bonus-outfits.sql, emblemas.sql e baus-por-horas.sql.
--
-- Como funciona:
--  * Cada pessoa tem um link: bnhsz.com.br/?ref=<login da Twitch dela>.
--  * Quem entra pelo link e vincula a Twitch no site (conta NOVA) vira "indicado" dessa pessoa.
--    Na hora o divulgador ganha 1 Baú do Divulgador no Inventário.
--  * Quando o indicado chega a 5 horas de live assistidas, o divulgador ganha 1 Chave do Divulgador.
--  * Metas (contam só indicados que já assistiram as 5 horas, decisão do BNH em 12/12):
--      25  = Emblema de Divulgador Bronze + Baú Raro + chave + Recruiter com os 2 addons (+1% EXP)
--      50  = Emblema de Divulgador Prata  + Baú Épico + chave + Entrepreneur com os 2 addons (+1,5% EXP)
--      100 = Emblema de Divulgador Ouro   + Baú Lendário + chave + Royal Costume com os 2 addons (+2,5% EXP)
--    Entrega automática. Outfits vão direto pra conta (não pro Inventário).
--  * Proteções: ninguém se indica; cada conta só pode ser indicada uma vez; só vale pra conta criada
--    nas últimas 48 horas (quem já tinha conta não conta) e criada depois da conta do divulgador.
-- =====================================================================

-- 1) Outfits das metas (aparecem no Set outfit, em "Especiais", só pra quem ganhou)
insert into public.outfits (id, nome, grupo, ordem) values
  ('recruiter',     'Recruiter',     'conquista', 41),
  ('entrepreneur',  'Entrepreneur',  'conquista', 42),
  ('royal-costume', 'Royal Costume', 'conquista', 43)
on conflict (id) do update set nome = excluded.nome, grupo = excluded.grupo, ordem = excluded.ordem;

-- bônus com os 2 addons (male ou female)
delete from public.outfit_bonus where outfit in ('recruiter', 'entrepreneur', 'royal-costume');
insert into public.outfit_bonus (outfit, sexo, cash_pct, exp_pct, ordem) values
  ('recruiter',     null, 0, 1,   41),
  ('entrepreneur',  null, 0, 1.5, 42),
  ('royal-costume', null, 0, 2.5, 43);

-- 2) Emblemas de divulgador
insert into public.emblemas (id, nome, descricao, numero, ordem) values
  ('divulgador-bronze', 'Divulgador Bronze', 'Trouxe 25 pessoas pra live do BNH.',  '25',  31),
  ('divulgador-prata',  'Divulgador Prata',  'Trouxe 50 pessoas pra live do BNH.',  '50',  32),
  ('divulgador-ouro',   'Divulgador Ouro',   'Trouxe 100 pessoas pra live do BNH.', '100', 33)
on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao, numero = excluded.numero, ordem = excluded.ordem;

-- 3) Indicações: quem trouxe quem
create table if not exists public.indicacoes (
  indicado    uuid primary key references public.perfis(id) on delete cascade,   -- uma vez só por conta
  divulgador  uuid not null references public.perfis(id) on delete cascade,
  criado_em   timestamptz not null default now(),
  chave_em    timestamptz,                                                     -- quando chegou nas 5 horas
  check (indicado <> divulgador)
);
create index if not exists indicacoes_divulgador_idx on public.indicacoes (divulgador);
alter table public.indicacoes enable row level security;
revoke all on public.indicacoes from anon, authenticated;   -- só pelas funções abaixo

-- metas e quem já recebeu
create table if not exists public.divulgacao_metas (
  nivel     integer primary key,
  pessoas   integer not null,
  emblema   text not null references public.emblemas(id),
  bau       text not null,
  outfit    text not null references public.outfits(id),
  exp_pct   numeric(5,2) not null
);
alter table public.divulgacao_metas enable row level security;
revoke insert, update, delete on public.divulgacao_metas from anon, authenticated;
grant select on public.divulgacao_metas to anon, authenticated;
drop policy if exists "Ver as metas de divulgacao" on public.divulgacao_metas;
create policy "Ver as metas de divulgacao" on public.divulgacao_metas for select to anon, authenticated using (true);
insert into public.divulgacao_metas (nivel, pessoas, emblema, bau, outfit, exp_pct) values
  (1,  25, 'divulgador-bronze', 'raro',     'recruiter',     1),
  (2,  50, 'divulgador-prata',  'epico',    'entrepreneur',  1.5),
  (3, 100, 'divulgador-ouro',   'lendario', 'royal-costume', 2.5)
on conflict (nivel) do update set pessoas = excluded.pessoas, emblema = excluded.emblema, bau = excluded.bau,
  outfit = excluded.outfit, exp_pct = excluded.exp_pct;

create table if not exists public.divulgacao_entregues (
  perfil_id    uuid not null references public.perfis(id) on delete cascade,
  nivel        integer not null references public.divulgacao_metas(nivel),
  entregue_em  timestamptz not null default now(),
  primary key (perfil_id, nivel)
);
alter table public.divulgacao_entregues enable row level security;
revoke all on public.divulgacao_entregues from anon, authenticated;

-- 4) Entrega as metas que a pessoa alcançou e ainda não recebeu
create or replace function public.entregar_metas_divulgacao(p_perfil uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
  m public.divulgacao_metas;
begin
  select count(*) into n from public.indicacoes where divulgador = p_perfil and chave_em is not null;
  for m in select * from public.divulgacao_metas where pessoas <= n order by nivel loop
    insert into public.divulgacao_entregues (perfil_id, nivel) values (p_perfil, m.nivel) on conflict do nothing;
    if found then
      insert into public.perfil_emblemas (perfil_id, emblema, motivo)
        values (p_perfil, m.emblema, 'Divulgou pra ' || m.pessoas || ' pessoas')
        on conflict (perfil_id, emblema) do nothing;
      perform public.dar_item(p_perfil, 'bau-' || m.bau, 1);
      perform public.dar_item(p_perfil, 'chave-' || m.bau, 1);
      -- outfit + Addon 1 + Addon 2 (male e female) direto na conta
      insert into public.perfil_outfits (perfil_id, outfit, tem_outfit, addons, motivo)
        values (p_perfil, m.outfit, true, 3, 'Meta de divulgação: ' || m.pessoas || ' pessoas')
        on conflict (perfil_id, outfit) do update set tem_outfit = true, addons = public.perfil_outfits.addons | 3;
    end if;
  end loop;
end;
$$;
revoke execute on function public.entregar_metas_divulgacao(uuid) from public, anon, authenticated;

-- 5) Registrar a indicação (o site chama logo depois do login de quem veio pelo link)
create or replace function public.registrar_indicacao(p_ref text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  eu_criado timestamptz;
  div public.perfis;
begin
  if eu is null then raise exception 'Entre com a Twitch primeiro'; end if;
  if coalesce(trim(p_ref), '') = '' then return jsonb_build_object('ok', false, 'motivo', 'sem_link'); end if;
  select * into div from public.perfis where lower(twitch_login) = lower(trim(p_ref)) limit 1;
  if div.id is null then return jsonb_build_object('ok', false, 'motivo', 'divulgador_nao_existe'); end if;
  if div.id = eu then return jsonb_build_object('ok', false, 'motivo', 'voce_mesmo'); end if;
  if exists (select 1 from public.indicacoes where indicado = eu) then return jsonb_build_object('ok', false, 'motivo', 'ja_indicado'); end if;
  select criado_em into eu_criado from public.perfis where id = eu;
  if eu_criado is null or eu_criado < now() - interval '48 hours' then
    return jsonb_build_object('ok', false, 'motivo', 'conta_antiga');
  end if;
  if div.criado_em >= eu_criado then return jsonb_build_object('ok', false, 'motivo', 'conta_antiga'); end if;
  -- quem indicou essa pessoa não pode ser indicado por ela (sem "troca" de indicação)
  if exists (select 1 from public.indicacoes where indicado = div.id and divulgador = eu) then
    return jsonb_build_object('ok', false, 'motivo', 'voce_mesmo');
  end if;

  insert into public.indicacoes (indicado, divulgador) values (eu, div.id) on conflict do nothing;
  if not found then return jsonb_build_object('ok', false, 'motivo', 'ja_indicado'); end if;
  perform public.dar_item(div.id, 'bau-divulgador', 1);
  return jsonb_build_object('ok', true, 'divulgador', coalesce(nullif(div.nome, ''), div.twitch_login));
end;
$$;
revoke execute on function public.registrar_indicacao(text) from public, anon;
grant execute on function public.registrar_indicacao(text) to authenticated;

-- 6) Chave do Divulgador quando o indicado chega a 5 horas (gatilho no mesmo contador de minutos de sempre)
create or replace function public.conferir_chave_divulgador()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ind public.indicacoes;
  total bigint;
begin
  select * into ind from public.indicacoes where indicado = new.perfil_id and chave_em is null;
  if ind.indicado is null then return new; end if;
  select coalesce(sum(minutos), 0) into total from public.assistido_dia where perfil_id = new.perfil_id;
  if total >= 300 then
    update public.indicacoes set chave_em = now() where indicado = new.perfil_id and chave_em is null;
    if found then
      perform public.dar_item(ind.divulgador, 'chave-divulgador', 1);
      perform public.entregar_metas_divulgacao(ind.divulgador);
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function public.conferir_chave_divulgador() from public, anon, authenticated;
drop trigger if exists conferir_chave_divulgador on public.assistido_dia;
create trigger conferir_chave_divulgador
  after insert or update of minutos on public.assistido_dia
  for each row execute function public.conferir_chave_divulgador();

-- 7) Minha divulgação (aba Divulgação): link, contagens, indicados e metas
create or replace function public.minha_divulgacao()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  v_login text;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'entrar'); end if;
  select twitch_login into v_login from public.perfis where id = eu;
  return jsonb_build_object(
    'ok', true,
    'login', v_login,
    'vinculados', (select count(*) from public.indicacoes where divulgador = eu),
    'validos', (select count(*) from public.indicacoes where divulgador = eu and chave_em is not null),
    'entregues', coalesce((select jsonb_agg(nivel order by nivel) from public.divulgacao_entregues where perfil_id = eu), '[]'::jsonb),
    'indicados', coalesce((select jsonb_agg(x order by x->>'criado_em' desc) from (
        select jsonb_build_object(
          'nome', coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome'),
          'minutos', least(coalesce((select sum(d.minutos) from public.assistido_dia d where d.perfil_id = i.indicado), 0), 300),
          'chave', i.chave_em is not null,
          'criado_em', i.criado_em) as x
          from public.indicacoes i join public.perfis p on p.id = i.indicado
         where i.divulgador = eu
         order by i.criado_em desc
         limit 200) s), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.minha_divulgacao() from public, anon;
grant execute on function public.minha_divulgacao() to authenticated;

-- 8) Ranking de divulgadores (só na aba Divulgação): quem trouxe mais pessoas que assistiram 5 horas
create or replace function public.ranking_divulgadores(p_limite integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  lim integer := least(greatest(coalesce(p_limite, 50), 1), 100);
  eu uuid := (select auth.uid());
  r jsonb; m jsonb;
begin
  with base as (
    select p.id, coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome') as nome, p.twitch_login as login, p.foto_url,
           count(*) filter (where i.chave_em is not null)::bigint as valor,
           count(*)::bigint as vinculados,
           max(i.chave_em) as ultimo, p.criado_em
      from public.indicacoes i
      join public.perfis p on p.id = i.divulgador
     where not exists (select 1 from public.admins a where a.perfil_id = p.id)
     group by p.id
    having count(*) filter (where i.chave_em is not null) > 0
  ), pos as (
    select *, row_number() over (order by valor desc, ultimo asc, criado_em asc) as posicao from base
  )
  select (select coalesce(jsonb_agg(jsonb_build_object('posicao', posicao, 'nome', nome, 'login', login, 'foto', foto_url,
            'outfit', public.outfit_do_ranking(id), 'valor', valor, 'vinculados', vinculados, 'eu', id = eu) order by posicao), '[]'::jsonb)
            from pos where posicao <= lim),
         (select jsonb_build_object('posicao', posicao, 'valor', valor) from pos where id = eu)
    into r, m;
  return jsonb_build_object('lista', r, 'eu', m);
end;
$$;
revoke execute on function public.ranking_divulgadores(integer) from public;
grant execute on function public.ranking_divulgadores(integer) to anon, authenticated;

-- 9) Prêmios do Baú do Divulgador. chance em DÉCIMOS de por cento (10 = 1%, 0,5 = 0,05%); soma = 1000 (100%)
create table if not exists public.bau_divulgador_premios (
  ordem      integer primary key,
  tipo       text not null check (tipo in ('gold_coins', 'points', 'rubini_coins', 'item')),
  quantidade bigint not null default 1,
  item       text,
  item_nome  text,
  chance     numeric(6,2) not null check (chance > 0)
);
alter table public.bau_divulgador_premios enable row level security;
revoke insert, update, delete on public.bau_divulgador_premios from anon, authenticated;
grant select on public.bau_divulgador_premios to anon, authenticated;
drop policy if exists "Ver os premios do bau do divulgador" on public.bau_divulgador_premios;
create policy "Ver os premios do bau do divulgador" on public.bau_divulgador_premios for select to anon, authenticated using (true);

delete from public.bau_divulgador_premios;
insert into public.bau_divulgador_premios (ordem, tipo, quantidade, item, item_nome, chance) values
  -- Cash: o que sobra das outras chances (57,65%)
  ( 1, 'gold_coins',    500000, null, null, 350),
  ( 2, 'gold_coins',   1000000, null, null, 160),
  ( 3, 'gold_coins',   2000000, null, null, 66.5),
  ( 4, 'points',           100, null, null, 100),
  ( 5, 'points',           250, null, null,  40),
  ( 6, 'points',           500, null, null,  20),
  ( 7, 'rubini_coins',       2, null, null,  40),
  ( 8, 'rubini_coins',       5, null, null,  20),
  ( 9, 'item', 1, 'boost-exp-50-1h',  'Boost +50% EXP (1 hora)',   40),
  (10, 'item', 1, 'boost-exp-50-3h',  'Boost +50% EXP (3 horas)',  30),
  (11, 'item', 1, 'boost-exp-100-1h', 'Boost +100% EXP (1 hora)',  20),
  (12, 'item', 1, 'boost-exp-100-3h', 'Boost +100% EXP (3 horas)', 10),
  -- Auras dos Baús de Raridade (1% na mais comum até 0,1% na Mítica)
  (20, 'item', 1, 'aura-comum',    'Aura de Prata',   10),
  (21, 'item', 1, 'aura-incomum',  'Aura Esmeralda',   8),
  (22, 'item', 1, 'aura-raro',     'Aura Safira',      6),
  (23, 'item', 1, 'aura-epico',    'Aura Arcana',      4),
  (24, 'item', 1, 'aura-lendario', 'Aura Celestial',   2),
  (25, 'item', 1, 'aura-mitico',   'Aura Mítica',      1),
  -- Auras dos Baús da Loja (Madeira 1% até Diamante 0,1%)
  (26, 'item', 1, 'aura-madeira',  'Aura do Bosque',  10),
  (27, 'item', 1, 'aura-pedra',    'Aura da Rocha',    9),
  (28, 'item', 1, 'aura-bronze',   'Aura Forjada',     8),
  (29, 'item', 1, 'aura-ferro',    'Aura de Aço',      7),
  (30, 'item', 1, 'aura-prata',    'Aura Lunar',       6),
  (31, 'item', 1, 'aura-ouro',     'Aura Solar',       5),
  (32, 'item', 1, 'aura-platina',  'Aura Boreal',      3),
  (33, 'item', 1, 'aura-diamante', 'Aura Prismática',  1),
  -- Auras do Baú Semanal (Fogo, Energia, Gelo, Veneno)
  (34, 'item', 1, 'aura-fogo',     'Aura de Fogo',     5),
  (35, 'item', 1, 'aura-energia',  'Aura de Energia',  5),
  (36, 'item', 1, 'aura-gelo',     'Aura de Gelo',     5),
  (37, 'item', 1, 'aura-veneno',   'Aura de Veneno',   5),
  -- Outfits raros
  (40, 'item', 1, 'full-golden',          'Golden Outfit Full', 3),
  (41, 'item', 1, 'pacote-ferumbras-hat', 'Ferumbras Hat',      0.5);

-- 10) Abrir o Baú do Divulgador: gasta 1 baú + 1 chave do divulgador e sorteia o prêmio
create or replace function public.abrir_bau_divulgador()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  q_bau integer;
  q_chave integer;
  pr public.bau_divulgador_premios;
  sorteio numeric;
  acumulado numeric := 0;
  tem_item integer;
  pf record;
begin
  if eu is null then raise exception 'Entre com a Twitch primeiro'; end if;
  select quantidade into q_bau from public.inventario where perfil_id = eu and item = 'bau-divulgador' for update;
  select quantidade into q_chave from public.inventario where perfil_id = eu and item = 'chave-divulgador' for update;
  if coalesce(q_bau, 0) < 1 then raise exception 'Você não tem esse baú'; end if;
  if coalesce(q_chave, 0) < 1 then raise exception 'Você não tem a chave desse baú'; end if;
  update public.inventario set quantidade = quantidade - 1, atualizado_em = now()
    where perfil_id = eu and item in ('bau-divulgador', 'chave-divulgador');
  delete from public.inventario where perfil_id = eu and item in ('bau-divulgador', 'chave-divulgador') and quantidade <= 0;

  -- sorteio feito aqui no servidor (0 a 1000, com casas decimais pra caber o 0,05%)
  sorteio := (random() * (select sum(chance) from public.bau_divulgador_premios))::numeric;
  for pr in select * from public.bau_divulgador_premios order by ordem loop
    acumulado := acumulado + pr.chance;
    exit when sorteio < acumulado;
  end loop;

  if pr.tipo = 'item' then
    tem_item := public.dar_item(eu, pr.item, pr.quantidade::integer);
  else
    if pr.tipo = 'gold_coins' then update public.perfis set gold_coins = gold_coins + pr.quantidade where id = eu;
    elsif pr.tipo = 'points' then update public.perfis set points = points + pr.quantidade where id = eu;
    else update public.perfis set rubini_coins = rubini_coins + pr.quantidade where id = eu; end if;
    insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (eu, pr.tipo, pr.quantidade, 'Abriu o Baú do Divulgador');
  end if;

  insert into public.bau_aberturas (perfil_id, bau_id, tipo, quantidade, outfit, addon, repetido)
    values (eu, 'divulgador', case when pr.tipo = 'item' then pr.item else pr.tipo end, pr.quantidade, null, null, false);

  select gold_coins, points, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object(
    'bau', 'divulgador', 'tipo', pr.tipo, 'quantidade', pr.quantidade, 'moeda', pr.tipo,
    'item', pr.item, 'item_nome', pr.item_nome, 'item_tem', tem_item, 'repetido', false, 'inventario', false,
    'gold_coins', pf.gold_coins, 'points', pf.points, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.abrir_bau_divulgador() from public, anon;
grant execute on function public.abrir_bau_divulgador() to authenticated;

notify pgrst, 'reload schema';

-- Conferência: tem que dar 1000 (= 100%)
select sum(chance) as soma_tem_que_dar_1000 from public.bau_divulgador_premios;
