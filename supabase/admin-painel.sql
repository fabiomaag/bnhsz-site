-- =====================================================================
-- bnhsz.com.br: PAINEL ADMIN (15/12/2026) — pode rodar mais de uma vez sem problema.
-- Rode DEPOIS de todos os outros (precisa de admins/sou_admin, inventario, dar_item,
-- emblemas, perfil_emblemas, auras, outfits e loja_baus).
--
--  * Aba ENVIAR: o BNH manda para qualquer pessoa
--      - moedas (Points, Rubini Coins, Cash), qualquer quantidade;
--      - qualquer item do Inventário (baús, chaves, boosts, auras, outfits, addons, Full);
--      - qualquer emblema.
--    Tudo passa pela função admin_enviar, que confere no banco que quem chama é admin.
--    Cada envio escreve uma linha no extrato da pessoa ("Enviado pelo BNH: ...")
--    e fica guardado na tabela admin_envios (lista "Últimos envios" do painel).
--  * Aba EXTRATO: o admin pode ler o extrato de qualquer pessoa.
-- =====================================================================

-- 1) O admin pode ler o extrato de todo mundo (cada pessoa continua vendo só o próprio)
drop policy if exists "Admin ve todo o extrato" on public.extrato;
create policy "Admin ve todo o extrato" on public.extrato
  for select to authenticated using ((select public.sou_admin()));

-- 2) Histórico dos envios do admin
create table if not exists public.admin_envios (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  tipo text not null check (tipo in ('moeda', 'item', 'emblema')),
  valor text not null,          -- moeda (points/rubini_coins/gold_coins), item (bau-raro...) ou emblema (id)
  quantidade bigint not null,
  nota text,
  enviado_por uuid references public.perfis(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index if not exists admin_envios_data_idx on public.admin_envios (criado_em desc);
alter table public.admin_envios enable row level security;
revoke all on public.admin_envios from anon;
revoke insert, update, delete on public.admin_envios from authenticated;
grant select on public.admin_envios to authenticated;
drop policy if exists "Admin ve os envios" on public.admin_envios;
create policy "Admin ve os envios" on public.admin_envios
  for select to authenticated using ((select public.sou_admin()));

-- 3) Procurar pessoas (só admin): devolve id, login, nome, foto e saldos
create or replace function public.admin_buscar_perfis(p_texto text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  t text := lower(trim(coalesce(p_texto, '')));
  res jsonb;
begin
  if not public.sou_admin() then raise exception 'Só o admin pode fazer isso'; end if;
  if length(t) < 2 then return '[]'::jsonb; end if;
  t := replace(replace(replace(t, '\', '\\'), '%', '\%'), '_', '\_');
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'login', x.twitch_login, 'nome', x.nome, 'foto', x.foto_url,
                                               'points', x.points, 'rubini_coins', x.rubini_coins, 'gold_coins', x.gold_coins)
                            order by x.comeca desc, x.nome), '[]'::jsonb)
    into res
    from (select p.id, p.twitch_login, p.foto_url, p.points, p.rubini_coins, p.gold_coins,
                 coalesce(nullif(p.nome, ''), p.twitch_login) as nome,
                 (lower(coalesce(p.nome, '')) like t || '%' or lower(coalesce(p.twitch_login, '')) like t || '%') as comeca
            from public.perfis p
           where lower(coalesce(p.nome, '')) like '%' || t || '%' or lower(coalesce(p.twitch_login, '')) like '%' || t || '%'
           order by 8 desc, 7
           limit 10) x;
  return res;
end;
$$;
revoke execute on function public.admin_buscar_perfis(text) from public, anon;
grant execute on function public.admin_buscar_perfis(text) to authenticated;

-- 4) O item existe no site? (pra não criar item com nome errado no Inventário)
create or replace function public.admin_item_valido(p_item text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare m text[];
begin
  if p_item is null then return false; end if;
  -- baús e chaves: os especiais + os da Loja
  m := regexp_match(p_item, '^(bau|chave)-([a-z0-9-]+)$');
  if m is not null then
    return m[2] in ('diario','divulgador','comum','incomum','raro','epico','lendario','mitico','haha','twitch')
        or exists (select 1 from public.loja_baus where id = m[2]);
  end if;
  -- outfit e addons
  m := regexp_match(p_item, '^outfit-([a-z0-9-]+)$');
  if m is not null then return exists (select 1 from public.outfits where id = m[1]); end if;
  m := regexp_match(p_item, '^addon-[12]-([a-z0-9-]+?)(-male|-female)?$');
  if m is not null then return exists (select 1 from public.outfits where id = m[1]); end if;
  m := regexp_match(p_item, '^full-([a-z0-9-]+)$');
  if m is not null then return exists (select 1 from public.outfits where id = m[1]); end if;
  if p_item = 'pacote-ferumbras-hat' then return true; end if;
  -- auras
  m := regexp_match(p_item, '^aura-([a-z0-9-]+)$');
  if m is not null then return exists (select 1 from public.auras where id = m[1]); end if;
  -- boosts
  return p_item ~ '^boost-exp$' or p_item ~ '^boost-(exp|cash)-(50|100)-(1|3)h$';
end;
$$;
revoke execute on function public.admin_item_valido(text) from public, anon, authenticated;

-- 5) ENVIAR (só admin)
--    p_tipo = 'moeda'   -> p_valor = points | rubini_coins | gold_coins, p_qtd = quantidade
--    p_tipo = 'item'    -> p_valor = id do item (bau-raro, aura-fogo, full-mage...), p_qtd = quantidade
--    p_tipo = 'emblema' -> p_valor = id do emblema (p_qtd é ignorado)
--    p_nota = recado opcional que aparece no extrato da pessoa
create or replace function public.admin_enviar(p_perfil uuid, p_tipo text, p_valor text, p_qtd bigint default 1, p_nota text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  pf public.perfis;
  nota text := nullif(left(trim(coalesce(p_nota, '')), 120), '');
  motivo text;
  nome_moeda text;
  nome_emb text;
  tem bigint;
begin
  if not public.sou_admin() then raise exception 'Só o admin pode fazer isso'; end if;
  select * into pf from public.perfis where id = p_perfil for update;
  if pf.id is null then raise exception 'Pessoa não encontrada'; end if;

  if p_tipo = 'moeda' then
    if p_valor not in ('points', 'rubini_coins', 'gold_coins') then raise exception 'Moeda inválida'; end if;
    if p_qtd is null or p_qtd < 1 or p_qtd > 1000000000 then raise exception 'Quantidade inválida (de 1 a 1.000.000.000)'; end if;
    nome_moeda := case p_valor when 'points' then 'Points' when 'rubini_coins' then 'Rubini Coins' else 'Cash' end;
    update public.perfis set
      points       = points       + case when p_valor = 'points'       then p_qtd::integer else 0 end,
      rubini_coins = rubini_coins + case when p_valor = 'rubini_coins' then p_qtd::integer else 0 end,
      gold_coins   = gold_coins   + case when p_valor = 'gold_coins'   then p_qtd else 0 end
     where id = p_perfil;
    motivo := 'Enviado pelo BNH' || coalesce(': ' || nota, '');
    insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (p_perfil, p_valor, p_qtd::integer, motivo);
    select case p_valor when 'points' then points when 'rubini_coins' then rubini_coins else gold_coins end
      into tem from public.perfis where id = p_perfil;

  elsif p_tipo = 'item' then
    if not public.admin_item_valido(p_valor) then raise exception 'Item inválido'; end if;
    if p_qtd is null or p_qtd < 1 or p_qtd > 1000 then raise exception 'Quantidade inválida (de 1 a 1000)'; end if;
    tem := public.dar_item(p_perfil, p_valor, p_qtd::integer);
    motivo := 'Enviado pelo BNH: [' || p_valor || ']' || coalesce(' (' || nota || ')', '');
    insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (p_perfil, 'item', p_qtd::integer, motivo);

  elsif p_tipo = 'emblema' then
    select nome || ' ' || numero into nome_emb from public.emblemas where id = p_valor;
    if nome_emb is null then raise exception 'Emblema inválido'; end if;
    if exists (select 1 from public.perfil_emblemas where perfil_id = p_perfil and emblema = p_valor) then
      raise exception 'Essa pessoa já tem esse emblema';
    end if;
    insert into public.perfil_emblemas (perfil_id, emblema, motivo) values (p_perfil, p_valor, 'Enviado pelo BNH');
    p_qtd := 1;
    motivo := 'Enviado pelo BNH: emblema ' || nome_emb || coalesce(' (' || nota || ')', '');
    insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (p_perfil, 'emblema', 1, motivo);
    tem := 1;

  else
    raise exception 'Tipo inválido';
  end if;

  insert into public.admin_envios (perfil_id, tipo, valor, quantidade, nota, enviado_por)
    values (p_perfil, p_tipo, p_valor, p_qtd, nota, eu);
  return jsonb_build_object('ok', true, 'tem', tem);
end;
$$;
revoke execute on function public.admin_enviar(uuid, text, text, bigint, text) from public, anon;
grant execute on function public.admin_enviar(uuid, text, text, bigint, text) to authenticated;

-- 6) Últimos envios (só admin), com o nome de quem recebeu
create or replace function public.admin_ultimos_envios(p_limite integer default 15)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.sou_admin() then raise exception 'Só o admin pode fazer isso'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('tipo', e.tipo, 'valor', e.valor, 'quantidade', e.quantidade,
            'nota', e.nota, 'criado_em', e.criado_em, 'login', p.twitch_login,
            'nome', coalesce(nullif(p.nome, ''), p.twitch_login)) order by e.criado_em desc)
     from (select * from public.admin_envios order by criado_em desc limit least(greatest(coalesce(p_limite, 15), 1), 50)) e
     join public.perfis p on p.id = e.perfil_id), '[]'::jsonb);
end;
$$;
revoke execute on function public.admin_ultimos_envios(integer) from public, anon;
grant execute on function public.admin_ultimos_envios(integer) to authenticated;
