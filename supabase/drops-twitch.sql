-- =====================================================================
-- Drops no chat da Twitch (07/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa de: baus.sql, hunts.sql e inventario-outfits.sql já rodados.
--
--  * Durante a live o robô do site sorteia 7 drops por hora entre quem está no chat
--    e tem conta no site: 3 baús, 3 chaves e 1 Boost de EXP.
--  * A pessoa sorteada tem 60 segundos pra digitar !resgatar no chat.
--    Resgatou: o item cai no Inventário (tabela inventario).
--  * Item novo: "Boost de EXP" (boost-exp no inventario). No Inventário tem o botão
--    "Ativar": dá +100% de EXP (2x) por 1 hora de live assistida.
--    Ele usa o mesmo sistema das boosts da Loja (boosts_ativos), com a boost 'drop-exp-100',
--    que NÃO aparece pra venda na Loja.
-- =====================================================================

-- 1) A boost do drop (não é vendida: o site e o comprar_boost ignoram ids que começam com 'drop-')
insert into public.loja_boosts (id, nome, tipo, pct, moeda, preco, horas, ordem, ativo) values
  ('drop-exp-100', 'Boost de EXP (drop)', 'exp', 100, 'gold_coins', 1, 1, 99, true)
on conflict (id) do update set
  nome = excluded.nome, tipo = excluded.tipo, pct = excluded.pct, horas = excluded.horas, ordem = excluded.ordem, ativo = excluded.ativo;

-- comprar_boost igual ao de antes, mas recusa a boost do drop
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
begin
  if eu is null then raise exception 'Entre com a Twitch primeiro'; end if;
  select * into b from public.loja_boosts where id = p_boost and ativo and id not like 'drop-%';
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

  insert into public.boosts_ativos (perfil_id, boost_id, minutos_restantes, atualizado_em)
    values (eu, b.id, b.horas * 60, now())
    on conflict (perfil_id, boost_id) do update
      set minutos_restantes = public.boosts_ativos.minutos_restantes + excluded.minutos_restantes,
          atualizado_em = now()
    returning minutos_restantes into resta;

  select gold_coins, rubini_coins into pf from public.perfis where id = eu;
  return jsonb_build_object('boost', b.id, 'minutos_restantes', resta,
                            'gold_coins', pf.gold_coins, 'rubini_coins', pf.rubini_coins);
end;
$$;
revoke execute on function public.comprar_boost(text) from public, anon;
grant execute on function public.comprar_boost(text) to authenticated;

-- 2) Histórico dos drops (quem foi sorteado, o quê, se resgatou)
create table if not exists public.drops_twitch (
  id bigserial primary key,
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  twitch_login text,
  item text not null,
  live_id text,
  sorteado_em timestamptz not null default now(),
  expira_em timestamptz not null,
  resgatado_em timestamptz
);
create index if not exists drops_twitch_perfil on public.drops_twitch (perfil_id, sorteado_em desc);
alter table public.drops_twitch enable row level security;
revoke all on public.drops_twitch from anon;
revoke insert, update, delete on public.drops_twitch from authenticated;
grant select on public.drops_twitch to authenticated;
drop policy if exists "Ver meus drops" on public.drops_twitch;
create policy "Ver meus drops" on public.drops_twitch
  for select to authenticated using (perfil_id = (select auth.uid()) or (select public.sou_admin()));

-- itens que podem cair no drop
create or replace function public.item_de_drop(p_item text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_item = 'boost-exp'
      or p_item in ('addon-1-jester', 'addon-2-jester')   -- 07/12: Jester só nos drops (chance bem baixa, no servidor)
      or p_item ~ '^(bau|chave)-(madeira|pedra|bronze|ferro|prata|ouro|platina|diamante)$';
$$;

-- 3) O robô registra o drop sorteado (só o servidor do site pode chamar)
create or replace function public.criar_drop(p_perfil uuid, p_item text, p_live_id text, p_login text, p_segundos integer default 60)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare novo bigint;
begin
  if not public.item_de_drop(p_item) then raise exception 'Item de drop inválido: %', p_item; end if;
  insert into public.drops_twitch (perfil_id, twitch_login, item, live_id, expira_em)
    values (p_perfil, p_login, p_item, p_live_id, now() + make_interval(secs => greatest(10, least(p_segundos, 600))))
    returning id into novo;
  return novo;
end;
$$;
revoke execute on function public.criar_drop(uuid, text, text, text, integer) from public, anon, authenticated;
grant execute on function public.criar_drop(uuid, text, text, text, integer) to service_role;

-- 4) A pessoa digitou !resgatar a tempo: o item cai no Inventário (só o servidor do site pode chamar)
create or replace function public.resgatar_drop(p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare d public.drops_twitch; tem integer;
begin
  select * into d from public.drops_twitch where id = p_id for update;
  if d.id is null then return jsonb_build_object('ok', false, 'erro', 'nao_existe'); end if;
  if d.resgatado_em is not null then return jsonb_build_object('ok', false, 'erro', 'ja_resgatado'); end if;
  -- 10 segundos de folga por causa do atraso do chat
  if now() > d.expira_em + interval '10 seconds' then return jsonb_build_object('ok', false, 'erro', 'expirou'); end if;
  tem := public.dar_item(d.perfil_id, d.item, 1);
  update public.drops_twitch set resgatado_em = now() where id = p_id;
  return jsonb_build_object('ok', true, 'item', d.item, 'tem', tem);
end;
$$;
revoke execute on function public.resgatar_drop(bigint) from public, anon, authenticated;
grant execute on function public.resgatar_drop(bigint) to service_role;

-- 5) Ativar um Boost de EXP do Inventário: gasta 1 e liga +100% de EXP por 1 hora de live assistida
--    (ativar outro com um já ligado soma mais 1 hora)
create or replace function public.ativar_boost_item(p_item text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  b public.loja_boosts;
  tem integer;
  resta integer;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a Twitch primeiro.'); end if;
  if p_item <> 'boost-exp' then return jsonb_build_object('ok', false, 'erro', 'Esse item não é uma boost.'); end if;
  select * into b from public.loja_boosts where id = 'drop-exp-100';
  if b.id is null then return jsonb_build_object('ok', false, 'erro', 'A boost ainda está sendo preparada. Tente mais tarde.'); end if;

  update public.inventario set quantidade = quantidade - 1, atualizado_em = now()
    where perfil_id = eu and item = p_item and quantidade > 0
    returning quantidade into tem;
  if tem is null then return jsonb_build_object('ok', false, 'erro', 'Você não tem esse Boost de EXP.'); end if;
  delete from public.inventario where perfil_id = eu and item = p_item and quantidade = 0;

  insert into public.boosts_ativos (perfil_id, boost_id, minutos_restantes, atualizado_em)
    values (eu, b.id, b.horas * 60, now())
    on conflict (perfil_id, boost_id) do update
      set minutos_restantes = public.boosts_ativos.minutos_restantes + excluded.minutos_restantes,
          atualizado_em = now()
    returning minutos_restantes into resta;

  return jsonb_build_object('ok', true, 'item_tem', tem, 'minutos_restantes', resta, 'pct', b.pct);
end;
$$;
revoke execute on function public.ativar_boost_item(text) from public, anon;
grant execute on function public.ativar_boost_item(text) to authenticated;

-- Pra conferir depois de uma live (quem ganhou e se resgatou):
--   select sorteado_em, twitch_login, item, resgatado_em is not null as resgatou
--   from public.drops_twitch order by id desc limit 50;
