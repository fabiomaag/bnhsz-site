-- =====================================================================
-- bnhsz.com.br: MERCADO (12/12/2026)
-- Os espectadores vendem itens do Inventário uns pros outros (Points, Rubini Coins ou Cash)
-- e mandam propostas de troca (itens + moedas dos dois lados).
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa de: baus.sql, inventario-outfits.sql e assista.sql já rodados.
--
-- REGRAS (pra mudar um número, troque aqui e rode de novo):
--  * Item anunciado ou oferecido numa proposta SAI do Inventário e fica guardado no Mercado
--    (não dá pra abrir, aplicar nem vender duas vezes). Cancelou/expirou/recusaram: volta sozinho.
--  * Moeda oferecida numa proposta também fica guardada até a resposta.
--  * Tudo acontece de uma vez no banco: o item e a moeda trocam de dono juntos, ou nada acontece.
--  * Taxa do Mercado: 5% das moedas que a pessoa RECEBE (arredondado pra baixo; abaixo de 20 não paga).
--    A taxa some (não vai pra ninguém): segura a inflação de moedas no site.
--  * Pra usar o Mercado: 2 horas de live assistida (mesma trava do resgate de Rubini Coins).
--  * Admin (conta do BNH) não compra nem vende: só olha e pode tirar anúncio (o item volta pro dono).
--  * Ninguém negocia consigo mesmo.
--  * Limites: 10 anúncios ativos, 5 propostas enviadas esperando resposta, 4 itens de cada lado da troca.
--  * Anúncio dura 7 dias; proposta dura 48 horas.
--  * Preço máximo: 10.000.000 por unidade (Points e Cash) e 100.000 Rubini Coins.
-- =====================================================================

-- 1) Tabelas (o site não mexe direto: só pelas funções lá embaixo)
create table if not exists public.mercado_anuncios (
  id bigint generated always as identity primary key,
  vendedor uuid not null references public.perfis(id) on delete cascade,
  item text not null,
  quantidade integer not null check (quantidade >= 0),          -- quanto ainda está à venda
  quantidade_inicial integer not null check (quantidade_inicial > 0),
  moeda text not null check (moeda in ('points', 'rubini_coins', 'gold_coins')),
  preco bigint not null check (preco > 0),                       -- preço de 1 unidade
  estado text not null default 'ativo' check (estado in ('ativo', 'vendido', 'cancelado', 'expirado', 'removido')),
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '7 days',
  fechado_em timestamptz
);
create index if not exists mercado_anuncios_ativos on public.mercado_anuncios (estado, criado_em desc);
create index if not exists mercado_anuncios_vendedor on public.mercado_anuncios (vendedor, estado);

create table if not exists public.mercado_propostas (
  id bigint generated always as identity primary key,
  de uuid not null references public.perfis(id) on delete cascade,
  para uuid not null references public.perfis(id) on delete cascade,
  da_itens jsonb not null default '[]'::jsonb,    -- [{"item":"bau-raro","q":1}] que quem propôs dá (guardados)
  da_moeda text check (da_moeda in ('points', 'rubini_coins', 'gold_coins')),
  da_valor bigint not null default 0 check (da_valor >= 0),
  pede_itens jsonb not null default '[]'::jsonb,  -- o que quem propôs quer receber
  pede_moeda text check (pede_moeda in ('points', 'rubini_coins', 'gold_coins')),
  pede_valor bigint not null default 0 check (pede_valor >= 0),
  mensagem text check (char_length(mensagem) <= 100),
  estado text not null default 'pendente' check (estado in ('pendente', 'aceita', 'recusada', 'cancelada', 'expirada')),
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '48 hours',
  fechado_em timestamptz
);
create index if not exists mercado_propostas_para on public.mercado_propostas (para, estado);
create index if not exists mercado_propostas_de on public.mercado_propostas (de, estado);

create table if not exists public.mercado_vendas (
  id bigint generated always as identity primary key,
  anuncio_id bigint references public.mercado_anuncios(id) on delete set null,
  proposta_id bigint references public.mercado_propostas(id) on delete set null,
  vendedor uuid references public.perfis(id) on delete set null,
  comprador uuid references public.perfis(id) on delete set null,
  item text,                      -- null numa troca (os itens ficam na proposta)
  quantidade integer not null default 0,
  moeda text,
  total bigint not null default 0,
  taxa bigint not null default 0,
  criado_em timestamptz not null default now()
);
create index if not exists mercado_vendas_quando on public.mercado_vendas (criado_em desc);

create table if not exists public.mercado_avisos (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  texto text not null,
  visto boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists mercado_avisos_perfil on public.mercado_avisos (perfil_id, visto, criado_em desc);

alter table public.mercado_anuncios enable row level security;
alter table public.mercado_propostas enable row level security;
alter table public.mercado_vendas enable row level security;
alter table public.mercado_avisos enable row level security;
revoke all on public.mercado_anuncios, public.mercado_propostas, public.mercado_vendas, public.mercado_avisos from anon, authenticated;

-- 2) Ajudantes (só o banco usa)
create or replace function public.mk_item_ok(p_item text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p_item ~ '^(bau|chave|outfit|addon|aura|boost|full|pacote)-[a-z0-9-]{1,60}$', false);
$$;

create or replace function public.mk_taxa(p_valor bigint)
returns bigint language sql immutable set search_path = '' as $$
  select case when coalesce(p_valor, 0) < 20 then 0 else (p_valor * 5) / 100 end;
$$;

create or replace function public.mk_moeda_nome(p_moeda text)
returns text language sql immutable set search_path = '' as $$
  select case p_moeda when 'points' then 'Points' when 'rubini_coins' then 'Rubini Coins' when 'gold_coins' then 'Cash' else p_moeda end;
$$;

create or replace function public.mk_preco_max(p_moeda text)
returns bigint language sql immutable set search_path = '' as $$
  select case when p_moeda = 'rubini_coins' then 100000 else 10000000 end::bigint;
$$;

-- muda o saldo (positivo põe, negativo tira) e escreve no extrato; dá erro se não tiver saldo
create or replace function public.mk_moeda(p_perfil uuid, p_moeda text, p_delta bigint, p_motivo text)
returns void language plpgsql security definer set search_path = '' as $$
declare tem bigint;
begin
  if coalesce(p_delta, 0) = 0 then return; end if;
  if p_moeda = 'points' then
    update public.perfis set points = points + p_delta where id = p_perfil and points + p_delta >= 0 returning points into tem;
  elsif p_moeda = 'rubini_coins' then
    update public.perfis set rubini_coins = rubini_coins + p_delta where id = p_perfil and rubini_coins + p_delta >= 0 returning rubini_coins into tem;
  elsif p_moeda = 'gold_coins' then
    update public.perfis set gold_coins = gold_coins + p_delta where id = p_perfil and gold_coins + p_delta >= 0 returning gold_coins into tem;
  else raise exception 'Moeda inválida'; end if;
  if tem is null then raise exception '% insuficientes', public.mk_moeda_nome(p_moeda); end if;
  insert into public.extrato (perfil_id, moeda, quantidade, motivo) values (p_perfil, p_moeda, p_delta, p_motivo);
end;
$$;

-- tira itens do Inventário; dá erro se não tiver
create or replace function public.mk_tirar_item(p_perfil uuid, p_item text, p_q integer)
returns void language plpgsql security definer set search_path = '' as $$
declare tem integer;
begin
  update public.inventario set quantidade = quantidade - p_q, atualizado_em = now()
   where perfil_id = p_perfil and item = p_item and quantidade >= p_q returning quantidade into tem;
  if tem is null then raise exception 'Item a menos no Inventário: %', p_item; end if;
end;
$$;

create or replace function public.mk_aviso(p_perfil uuid, p_texto text)
returns void language sql security definer set search_path = '' as $$
  insert into public.mercado_avisos (perfil_id, texto) values (p_perfil, left(p_texto, 200));
$$;

create or replace function public.mk_login(p_perfil uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(nome, ''), twitch_login, 'alguém') from public.perfis where id = p_perfil;
$$;

-- confere se a pessoa pode negociar; devolve o erro (ou null)
create or replace function public.mk_pode(p_perfil uuid)
returns text language plpgsql stable security definer set search_path = '' as $$
declare v_min bigint;
begin
  if p_perfil is null then return 'Entre com a sua conta da Twitch.'; end if;
  if exists (select 1 from public.admins where perfil_id = p_perfil) then
    return 'A conta do BNH não negocia no Mercado (só acompanha).';
  end if;
  select coalesce(sum(minutos), 0) into v_min from public.assistido where perfil_id = p_perfil;
  if v_min < 120 then
    return 'Pra usar o Mercado, assista pelo menos 2 horas de live (você tem ' || v_min || ' min).';
  end if;
  return null;
end;
$$;

-- devolve tudo que venceu (anúncio 7 dias, proposta 48 horas)
create or replace function public.mk_limpar()
returns void language plpgsql security definer set search_path = '' as $$
declare a record; p record; x jsonb;
begin
  for a in select * from public.mercado_anuncios where estado = 'ativo' and expira_em < now() for update skip locked loop
    if a.quantidade > 0 then perform public.dar_item(a.vendedor, a.item, a.quantidade); end if;
    update public.mercado_anuncios set estado = 'expirado', fechado_em = now() where id = a.id;
    perform public.mk_aviso(a.vendedor, 'Seu anúncio venceu (7 dias) e o que sobrou voltou pro seu Inventário.');
  end loop;
  for p in select * from public.mercado_propostas where estado = 'pendente' and expira_em < now() for update skip locked loop
    for x in select * from jsonb_array_elements(p.da_itens) loop
      perform public.dar_item(p.de, x->>'item', (x->>'q')::integer);
    end loop;
    if p.da_valor > 0 then perform public.mk_moeda(p.de, p.da_moeda, p.da_valor, 'Mercado: proposta venceu (devolvido)'); end if;
    update public.mercado_propostas set estado = 'expirada', fechado_em = now() where id = p.id;
    perform public.mk_aviso(p.de, 'Sua proposta pra ' || public.mk_login(p.para) || ' venceu sem resposta. Tudo voltou pra você.');
  end loop;
end;
$$;

-- confere e junta a lista de itens da proposta: [{"item":..,"q":..}] sem repetir
create or replace function public.mk_itens(p_lista jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare r jsonb;
begin
  if p_lista is null or jsonb_typeof(p_lista) <> 'array' then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(jsonb_build_object('item', item, 'q', q) order by item), '[]'::jsonb) into r
    from (select x->>'item' as item, sum(greatest(0, least(1000, coalesce((x->>'q')::integer, 0)))) as q
            from jsonb_array_elements(p_lista) x group by 1) t
   where q > 0;
  if exists (select 1 from jsonb_array_elements(r) y where not public.mk_item_ok(y->>'item')) then
    raise exception 'Esse item não pode ser negociado';
  end if;
  if jsonb_array_length(r) > 4 then raise exception 'No máximo 4 itens diferentes de cada lado'; end if;
  return r;
end;
$$;

revoke execute on function public.mk_moeda(uuid, text, bigint, text), public.mk_tirar_item(uuid, text, integer),
  public.mk_aviso(uuid, text), public.mk_login(uuid), public.mk_pode(uuid), public.mk_limpar()
  from public, anon, authenticated;

-- 3) Ver o Mercado (qualquer um, mesmo sem entrar)
create or replace function public.mercado_listar()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_anuncios jsonb; v_vendas jsonb; v_medias jsonb;
begin
  perform public.mk_limpar();
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'item', a.item, 'q', a.quantidade, 'moeda', a.moeda, 'preco', a.preco,
           'criado_em', a.criado_em, 'expira_em', a.expira_em, 'login', p.twitch_login, 'nome', coalesce(nullif(p.nome, ''), p.twitch_login),
           'meu', a.vendedor = (select auth.uid())) order by a.criado_em desc), '[]'::jsonb)
    into v_anuncios
    from public.mercado_anuncios a join public.perfis p on p.id = a.vendedor
   where a.estado = 'ativo' and a.quantidade > 0;
  -- últimas 30 vendas (público, estilo "o que está saindo")
  select coalesce(jsonb_agg(x order by (x->>'criado_em') desc), '[]'::jsonb) into v_vendas from (
    select jsonb_build_object('item', v.item, 'q', v.quantidade, 'moeda', v.moeda, 'total', v.total, 'criado_em', v.criado_em,
             'vendedor', coalesce(nullif(pv.nome, ''), pv.twitch_login), 'vendedor_login', pv.twitch_login,
             'comprador', coalesce(nullif(pc.nome, ''), pc.twitch_login), 'comprador_login', pc.twitch_login) as x
      from public.mercado_vendas v
      left join public.perfis pv on pv.id = v.vendedor left join public.perfis pc on pc.id = v.comprador
     where v.anuncio_id is not null
     order by v.criado_em desc limit 30) t;
  -- preço médio de cada item nos últimos 14 dias (por moeda)
  select coalesce(jsonb_object_agg(item || '|' || moeda, jsonb_build_object('media', media, 'vendas', n)), '{}'::jsonb) into v_medias from (
    select item, moeda, round(sum(total)::numeric / nullif(sum(quantidade), 0))::bigint as media, count(*) as n
      from public.mercado_vendas
     where anuncio_id is not null and criado_em > now() - interval '14 days' and quantidade > 0
     group by item, moeda) t;
  return jsonb_build_object('ok', true, 'anuncios', v_anuncios, 'vendas', v_vendas, 'medias', v_medias);
end;
$$;
revoke execute on function public.mercado_listar() from public;
grant execute on function public.mercado_listar() to anon, authenticated;

-- 4) As minhas coisas no Mercado: anúncios, propostas, histórico e avisos
create or replace function public.mercado_meu()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := (select auth.uid());
  v_recebidas jsonb; v_enviadas jsonb; v_hist jsonb; v_avisos jsonb; v_meus jsonb; v_nao bigint;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;
  perform public.mk_limpar();
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'item', a.item, 'q', a.quantidade, 'q0', a.quantidade_inicial, 'moeda', a.moeda,
           'preco', a.preco, 'estado', a.estado, 'criado_em', a.criado_em, 'expira_em', a.expira_em) order by a.criado_em desc), '[]'::jsonb)
    into v_meus from public.mercado_anuncios a where a.vendedor = eu and a.estado = 'ativo';
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'login', d.twitch_login, 'nome', coalesce(nullif(d.nome, ''), d.twitch_login),
           'da_itens', p.da_itens, 'da_moeda', p.da_moeda, 'da_valor', p.da_valor,
           'pede_itens', p.pede_itens, 'pede_moeda', p.pede_moeda, 'pede_valor', p.pede_valor,
           'mensagem', p.mensagem, 'criado_em', p.criado_em, 'expira_em', p.expira_em) order by p.criado_em desc), '[]'::jsonb)
    into v_recebidas from public.mercado_propostas p join public.perfis d on d.id = p.de where p.para = eu and p.estado = 'pendente';
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'login', d.twitch_login, 'nome', coalesce(nullif(d.nome, ''), d.twitch_login),
           'da_itens', p.da_itens, 'da_moeda', p.da_moeda, 'da_valor', p.da_valor,
           'pede_itens', p.pede_itens, 'pede_moeda', p.pede_moeda, 'pede_valor', p.pede_valor,
           'mensagem', p.mensagem, 'criado_em', p.criado_em, 'expira_em', p.expira_em) order by p.criado_em desc), '[]'::jsonb)
    into v_enviadas from public.mercado_propostas p join public.perfis d on d.id = p.para where p.de = eu and p.estado = 'pendente';
  -- histórico: minhas compras e vendas (últimas 30) + trocas fechadas
  select coalesce(jsonb_agg(x order by (x->>'criado_em') desc), '[]'::jsonb) into v_hist from (
    select jsonb_build_object('tipo', case when v.proposta_id is not null then 'troca' when v.vendedor = eu then 'venda' else 'compra' end,
             'item', v.item, 'q', v.quantidade, 'moeda', v.moeda, 'total', v.total, 'taxa', v.taxa, 'criado_em', v.criado_em,
             'com', case when v.vendedor = eu then coalesce(nullif(pc.nome, ''), pc.twitch_login) else coalesce(nullif(pv.nome, ''), pv.twitch_login) end,
             'com_login', case when v.vendedor = eu then pc.twitch_login else pv.twitch_login end,
             'proposta', case when v.proposta_id is not null then (select jsonb_build_object('da_itens', pp.da_itens, 'da_moeda', pp.da_moeda,
                 'da_valor', pp.da_valor, 'pede_itens', pp.pede_itens, 'pede_moeda', pp.pede_moeda, 'pede_valor', pp.pede_valor, 'eu_propus', pp.de = eu)
                 from public.mercado_propostas pp where pp.id = v.proposta_id) end) as x
      from public.mercado_vendas v
      left join public.perfis pv on pv.id = v.vendedor left join public.perfis pc on pc.id = v.comprador
     where v.vendedor = eu or v.comprador = eu
     order by v.criado_em desc limit 30) t;
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'texto', texto, 'visto', visto, 'criado_em', criado_em) order by criado_em desc), '[]'::jsonb)
    into v_avisos from (select * from public.mercado_avisos where perfil_id = eu order by criado_em desc limit 15) t;
  select count(*) into v_nao from public.mercado_avisos where perfil_id = eu and not visto;
  return jsonb_build_object('ok', true, 'pode', public.mk_pode(eu) is null, 'motivo', public.mk_pode(eu),
    'anuncios', v_meus, 'recebidas', v_recebidas, 'enviadas', v_enviadas, 'historico', v_hist,
    'avisos', v_avisos, 'nao_vistos', v_nao);
end;
$$;
revoke execute on function public.mercado_meu() from public, anon;
grant execute on function public.mercado_meu() to authenticated;

create or replace function public.mercado_avisos_vistos()
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  update public.mercado_avisos set visto = true where perfil_id = (select auth.uid()) and not visto;
  return jsonb_build_object('ok', true);
end;
$$;
revoke execute on function public.mercado_avisos_vistos() from public, anon;
grant execute on function public.mercado_avisos_vistos() to authenticated;

-- 5) Anunciar (o item sai do Inventário e fica guardado no anúncio)
create or replace function public.mercado_anunciar(p_item text, p_qtd integer, p_moeda text, p_preco bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare eu uuid := (select auth.uid()); erro text; v_id bigint;
begin
  erro := public.mk_pode(eu);
  if erro is not null then return jsonb_build_object('ok', false, 'erro', erro); end if;
  if not public.mk_item_ok(p_item) then return jsonb_build_object('ok', false, 'erro', 'Esse item não pode ser vendido.'); end if;
  if p_moeda not in ('points', 'rubini_coins', 'gold_coins') then return jsonb_build_object('ok', false, 'erro', 'Escolha a moeda.'); end if;
  if coalesce(p_qtd, 0) < 1 or p_qtd > 1000 then return jsonb_build_object('ok', false, 'erro', 'Quantidade inválida.'); end if;
  if coalesce(p_preco, 0) < 1 or p_preco > public.mk_preco_max(p_moeda) then
    return jsonb_build_object('ok', false, 'erro', 'Preço inválido (máximo ' || public.mk_preco_max(p_moeda) || ' ' || public.mk_moeda_nome(p_moeda) || ').');
  end if;
  perform 1 from public.perfis where id = eu for update;  -- uma coisa de cada vez por pessoa
  if (select count(*) from public.mercado_anuncios where vendedor = eu and estado = 'ativo') >= 10 then
    return jsonb_build_object('ok', false, 'erro', 'Você já tem 10 anúncios ativos. Cancele um ou espere vender.');
  end if;
  begin
    perform public.mk_tirar_item(eu, p_item, p_qtd);
  exception when others then
    return jsonb_build_object('ok', false, 'erro', 'Você não tem essa quantidade no Inventário.');
  end;
  insert into public.mercado_anuncios (vendedor, item, quantidade, quantidade_inicial, moeda, preco)
    values (eu, p_item, p_qtd, p_qtd, p_moeda, p_preco) returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id,
    'item_tem', coalesce((select quantidade from public.inventario where perfil_id = eu and item = p_item), 0));
end;
$$;
revoke execute on function public.mercado_anunciar(text, integer, text, bigint) from public, anon;
grant execute on function public.mercado_anunciar(text, integer, text, bigint) to authenticated;

-- 6) Cancelar anúncio (dono) ou tirar anúncio (admin): o que sobrou volta pro dono
create or replace function public.mercado_cancelar(p_id bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare eu uuid := (select auth.uid()); a public.mercado_anuncios; adm boolean;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;
  adm := exists (select 1 from public.admins where perfil_id = eu);
  select * into a from public.mercado_anuncios where id = p_id for update;
  if a.id is null or a.estado <> 'ativo' then return jsonb_build_object('ok', false, 'erro', 'Esse anúncio não está mais ativo.'); end if;
  if a.vendedor <> eu and not adm then return jsonb_build_object('ok', false, 'erro', 'Esse anúncio não é seu.'); end if;
  if a.quantidade > 0 then perform public.dar_item(a.vendedor, a.item, a.quantidade); end if;
  update public.mercado_anuncios set estado = case when a.vendedor = eu then 'cancelado' else 'removido' end, fechado_em = now() where id = a.id;
  if a.vendedor <> eu then
    perform public.mk_aviso(a.vendedor, 'O BNH tirou um anúncio seu do Mercado. O item voltou pro seu Inventário.');
  end if;
  return jsonb_build_object('ok', true, 'item', a.item, 'devolvido', a.quantidade);
end;
$$;
revoke execute on function public.mercado_cancelar(bigint) from public, anon;
grant execute on function public.mercado_cancelar(bigint) to authenticated;

-- 7) Comprar: a moeda sai do comprador, o vendedor recebe (menos 5%) e o item vai pro Inventário, tudo junto
create or replace function public.mercado_comprar(p_id bigint, p_qtd integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := (select auth.uid()); erro text; a public.mercado_anuncios;
  v_total bigint; v_taxa bigint; v_nome text; v_tem integer;
begin
  erro := public.mk_pode(eu);
  if erro is not null then return jsonb_build_object('ok', false, 'erro', erro); end if;
  select * into a from public.mercado_anuncios where id = p_id for update;
  if a.id is null or a.estado <> 'ativo' or a.quantidade < 1 or a.expira_em < now() then
    return jsonb_build_object('ok', false, 'erro', 'Esse anúncio não está mais à venda.');
  end if;
  if a.vendedor = eu then return jsonb_build_object('ok', false, 'erro', 'Esse anúncio é seu.'); end if;
  if coalesce(p_qtd, 0) < 1 then return jsonb_build_object('ok', false, 'erro', 'Quantidade inválida.'); end if;
  if p_qtd > a.quantidade then return jsonb_build_object('ok', false, 'erro', 'Só tem ' || a.quantidade || ' à venda.'); end if;
  v_total := a.preco * p_qtd;
  if v_total > 2000000000 then return jsonb_build_object('ok', false, 'erro', 'Compra grande demais: compre menos de uma vez.'); end if;
  v_taxa := public.mk_taxa(v_total);
  v_nome := a.item;
  -- trava as duas contas sempre na mesma ordem (evita duas compras se enroscarem)
  perform 1 from public.perfis where id in (eu, a.vendedor) order by id for update;
  begin
    perform public.mk_moeda(eu, a.moeda, -v_total, 'Mercado: comprou ' || p_qtd || 'x [' || v_nome || '] de ' || public.mk_login(a.vendedor));
  exception when others then
    return jsonb_build_object('ok', false, 'erro', public.mk_moeda_nome(a.moeda) || ' insuficientes.');
  end;
  perform public.mk_moeda(a.vendedor, a.moeda, v_total - v_taxa,
    'Mercado: vendeu ' || p_qtd || 'x [' || v_nome || '] pra ' || public.mk_login(eu) || case when v_taxa > 0 then ' (taxa ' || v_taxa || ')' else '' end);
  v_tem := public.dar_item(eu, a.item, p_qtd);
  update public.mercado_anuncios set quantidade = quantidade - p_qtd,
         estado = case when quantidade - p_qtd = 0 then 'vendido' else 'ativo' end,
         fechado_em = case when quantidade - p_qtd = 0 then now() end
   where id = a.id;
  insert into public.mercado_vendas (anuncio_id, vendedor, comprador, item, quantidade, moeda, total, taxa)
    values (a.id, a.vendedor, eu, a.item, p_qtd, a.moeda, v_total, v_taxa);
  perform public.mk_aviso(a.vendedor, public.mk_login(eu) || ' comprou ' || p_qtd || 'x [' || a.item || '] e você recebeu ' ||
    (v_total - v_taxa) || ' ' || public.mk_moeda_nome(a.moeda) || '.');
  return jsonb_build_object('ok', true, 'item', a.item, 'q', p_qtd, 'total', v_total, 'moeda', a.moeda, 'item_tem', v_tem,
    'saldos', (select jsonb_build_object('points', points, 'rubini_coins', rubini_coins, 'gold_coins', gold_coins) from public.perfis where id = eu));
end;
$$;
revoke execute on function public.mercado_comprar(bigint, integer) from public, anon;
grant execute on function public.mercado_comprar(bigint, integer) to authenticated;

-- 8) Itens que alguém pode negociar (pra montar a proposta de troca)
create or replace function public.mercado_itens_de(p_login text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p public.perfis; eu uuid := (select auth.uid());
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;
  select * into p from public.perfis where lower(twitch_login) = lower(trim(coalesce(p_login, ''))) order by criado_em limit 1;
  if p.id is null then return jsonb_build_object('ok', false, 'erro', 'Não achei essa pessoa. Confira o nome da Twitch.'); end if;
  if p.id = eu then return jsonb_build_object('ok', false, 'erro', 'Você não pode negociar com você mesmo.'); end if;
  if exists (select 1 from public.admins where perfil_id = p.id) then
    return jsonb_build_object('ok', false, 'erro', 'A conta do BNH não negocia no Mercado.');
  end if;
  return jsonb_build_object('ok', true, 'login', p.twitch_login, 'nome', coalesce(nullif(p.nome, ''), p.twitch_login), 'foto', p.foto_url,
    'itens', coalesce((select jsonb_agg(jsonb_build_object('item', item, 'q', quantidade) order by item)
                         from public.inventario where perfil_id = p.id and quantidade > 0 and public.mk_item_ok(item)), '[]'::jsonb));
end;
$$;
revoke execute on function public.mercado_itens_de(text) from public, anon;
grant execute on function public.mercado_itens_de(text) to authenticated;

-- 9) Mandar proposta de troca (o que eu dou fica guardado até a resposta)
create or replace function public.mercado_propor(p_login text, p_da_itens jsonb, p_da_moeda text, p_da_valor bigint,
  p_pede_itens jsonb, p_pede_moeda text, p_pede_valor bigint, p_mensagem text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := (select auth.uid()); erro text; outro public.perfis; da jsonb; pede jsonb; x jsonb; v_id bigint; v_msg text;
begin
  erro := public.mk_pode(eu);
  if erro is not null then return jsonb_build_object('ok', false, 'erro', erro); end if;
  select * into outro from public.perfis where lower(twitch_login) = lower(trim(coalesce(p_login, ''))) order by criado_em limit 1;
  if outro.id is null then return jsonb_build_object('ok', false, 'erro', 'Não achei essa pessoa.'); end if;
  if outro.id = eu then return jsonb_build_object('ok', false, 'erro', 'Você não pode negociar com você mesmo.'); end if;
  if exists (select 1 from public.admins where perfil_id = outro.id) then
    return jsonb_build_object('ok', false, 'erro', 'A conta do BNH não negocia no Mercado.');
  end if;
  begin
    da := public.mk_itens(p_da_itens); pede := public.mk_itens(p_pede_itens);
  exception when others then
    return jsonb_build_object('ok', false, 'erro', 'Confira os itens: até 4 de cada lado, só itens do Inventário.');
  end;
  p_da_valor := greatest(0, coalesce(p_da_valor, 0)); p_pede_valor := greatest(0, coalesce(p_pede_valor, 0));
  if p_da_valor = 0 then p_da_moeda := null; end if;
  if p_pede_valor = 0 then p_pede_moeda := null; end if;
  if (p_da_valor > 0 and (p_da_moeda is null or p_da_moeda not in ('points', 'rubini_coins', 'gold_coins') or p_da_valor > public.mk_preco_max(p_da_moeda)))
     or (p_pede_valor > 0 and (p_pede_moeda is null or p_pede_moeda not in ('points', 'rubini_coins', 'gold_coins') or p_pede_valor > public.mk_preco_max(p_pede_moeda))) then
    return jsonb_build_object('ok', false, 'erro', 'Confira as moedas da proposta.');
  end if;
  if jsonb_array_length(da) = 0 and p_da_valor = 0 then return jsonb_build_object('ok', false, 'erro', 'Escolha o que você vai dar.'); end if;
  if jsonb_array_length(pede) = 0 and p_pede_valor = 0 then return jsonb_build_object('ok', false, 'erro', 'Escolha o que você quer receber.'); end if;
  if jsonb_array_length(da) = 0 and jsonb_array_length(pede) = 0 then
    return jsonb_build_object('ok', false, 'erro', 'Uma troca precisa ter pelo menos um item.');
  end if;
  v_msg := nullif(left(btrim(regexp_replace(coalesce(p_mensagem, ''), '\s+', ' ', 'g')), 100), '');
  perform 1 from public.perfis where id = eu for update;
  if (select count(*) from public.mercado_propostas where de = eu and estado = 'pendente') >= 5 then
    return jsonb_build_object('ok', false, 'erro', 'Você já tem 5 propostas esperando resposta. Espere ou cancele uma.');
  end if;
  if (select count(*) from public.mercado_propostas where de = eu and para = outro.id and estado = 'pendente') >= 2 then
    return jsonb_build_object('ok', false, 'erro', 'Você já mandou 2 propostas pra essa pessoa. Espere a resposta.');
  end if;
  begin
    for x in select * from jsonb_array_elements(da) loop
      perform public.mk_tirar_item(eu, x->>'item', (x->>'q')::integer);
    end loop;
    if p_da_valor > 0 then
      perform public.mk_moeda(eu, p_da_moeda, -p_da_valor, 'Mercado: guardado na proposta pra ' || public.mk_login(outro.id));
    end if;
  exception when others then
    return jsonb_build_object('ok', false, 'erro', 'Você não tem tudo isso que está oferecendo.');
  end;
  insert into public.mercado_propostas (de, para, da_itens, da_moeda, da_valor, pede_itens, pede_moeda, pede_valor, mensagem)
    values (eu, outro.id, da, p_da_moeda, p_da_valor, pede, p_pede_moeda, p_pede_valor, v_msg) returning id into v_id;
  perform public.mk_aviso(outro.id, public.mk_login(eu) || ' te mandou uma proposta de troca. Veja no Mercado, em Propostas.');
  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;
revoke execute on function public.mercado_propor(text, jsonb, text, bigint, jsonb, text, bigint, text) from public, anon;
grant execute on function public.mercado_propor(text, jsonb, text, bigint, jsonb, text, bigint, text) to authenticated;

-- 10) Responder proposta (aceitar ou recusar) ou cancelar a minha
create or replace function public.mercado_responder(p_id bigint, p_acao text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := (select auth.uid()); erro text; p public.mercado_propostas; x jsonb; tx_da bigint; tx_pede bigint;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;
  select * into p from public.mercado_propostas where id = p_id for update;
  if p.id is null or p.estado <> 'pendente' then return jsonb_build_object('ok', false, 'erro', 'Essa proposta não está mais valendo.'); end if;

  if p_acao in ('recusar', 'cancelar') then
    if (p_acao = 'recusar' and p.para <> eu) or (p_acao = 'cancelar' and p.de <> eu) then
      return jsonb_build_object('ok', false, 'erro', 'Essa proposta não é sua.');
    end if;
    for x in select * from jsonb_array_elements(p.da_itens) loop
      perform public.dar_item(p.de, x->>'item', (x->>'q')::integer);
    end loop;
    if p.da_valor > 0 then perform public.mk_moeda(p.de, p.da_moeda, p.da_valor, 'Mercado: proposta ' ||
      case when p_acao = 'recusar' then 'recusada' else 'cancelada' end || ' (devolvido)'); end if;
    update public.mercado_propostas set estado = case when p_acao = 'recusar' then 'recusada' else 'cancelada' end, fechado_em = now() where id = p.id;
    if p_acao = 'recusar' then
      perform public.mk_aviso(p.de, public.mk_login(eu) || ' recusou a sua proposta. Tudo voltou pra você.');
    end if;
    return jsonb_build_object('ok', true, 'estado', case when p_acao = 'recusar' then 'recusada' else 'cancelada' end);
  end if;

  if p_acao <> 'aceitar' then return jsonb_build_object('ok', false, 'erro', 'Ação inválida.'); end if;
  if p.para <> eu then return jsonb_build_object('ok', false, 'erro', 'Essa proposta não é pra você.'); end if;
  if p.expira_em < now() then return jsonb_build_object('ok', false, 'erro', 'Essa proposta venceu.'); end if;
  erro := public.mk_pode(eu);
  if erro is not null then return jsonb_build_object('ok', false, 'erro', erro); end if;
  perform 1 from public.perfis where id in (p.de, p.para) order by id for update;
  tx_da := public.mk_taxa(p.da_valor); tx_pede := public.mk_taxa(p.pede_valor);
  begin
    -- o que quem aceitou entrega (sai agora; se faltar algo, nada acontece)
    for x in select * from jsonb_array_elements(p.pede_itens) loop
      perform public.mk_tirar_item(eu, x->>'item', (x->>'q')::integer);
      perform public.dar_item(p.de, x->>'item', (x->>'q')::integer);
    end loop;
    if p.pede_valor > 0 then
      perform public.mk_moeda(eu, p.pede_moeda, -p.pede_valor, 'Mercado: troca com ' || public.mk_login(p.de));
      perform public.mk_moeda(p.de, p.pede_moeda, p.pede_valor - tx_pede, 'Mercado: troca com ' || public.mk_login(eu) ||
        case when tx_pede > 0 then ' (taxa ' || tx_pede || ')' else '' end);
    end if;
  exception when others then
    return jsonb_build_object('ok', false, 'erro', 'Você não tem tudo o que a pessoa pediu. Confira o seu Inventário e os seus saldos.');
  end;
  -- o que quem propôs dá (já estava guardado)
  for x in select * from jsonb_array_elements(p.da_itens) loop
    perform public.dar_item(eu, x->>'item', (x->>'q')::integer);
  end loop;
  if p.da_valor > 0 then
    perform public.mk_moeda(eu, p.da_moeda, p.da_valor - tx_da, 'Mercado: troca com ' || public.mk_login(p.de) ||
      case when tx_da > 0 then ' (taxa ' || tx_da || ')' else '' end);
  end if;
  update public.mercado_propostas set estado = 'aceita', fechado_em = now() where id = p.id;
  insert into public.mercado_vendas (proposta_id, vendedor, comprador, quantidade, moeda, total, taxa)
    values (p.id, p.para, p.de, 0, null, 0, tx_da + tx_pede);
  perform public.mk_aviso(p.de, public.mk_login(eu) || ' aceitou a sua proposta! Os itens já estão no seu Inventário.');
  return jsonb_build_object('ok', true, 'estado', 'aceita',
    'saldos', (select jsonb_build_object('points', points, 'rubini_coins', rubini_coins, 'gold_coins', gold_coins) from public.perfis where id = eu));
end;
$$;
revoke execute on function public.mercado_responder(bigint, text) from public, anon;
grant execute on function public.mercado_responder(bigint, text) to authenticated;

notify pgrst, 'reload schema';

-- Conferência: deve aparecer {"ok": true, "anuncios": [], ...}
select public.mercado_listar();
