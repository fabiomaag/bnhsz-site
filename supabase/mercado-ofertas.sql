-- =====================================================================
-- bnhsz.com.br: MERCADO, OFERTAS DE COMPRA (14/12/2026)
-- "Compro Chave do Baú Épico, pago X": a pessoa diz o item, quantos quer e quanto paga por cada um.
-- Quem tem o item vende direto pra oferta, na hora.
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run), DEPOIS do mercado.sql.
-- Pode rodar de novo sem problema.
--
-- REGRAS (iguais às do Mercado, pra mudar um número troque aqui e rode de novo):
--  * As moedas da oferta (preço x quantidade) SAEM do saldo na hora e ficam guardadas no Mercado.
--    Assim quem vende sempre recebe. Cancelou ou venceu (7 dias)? O que sobrou volta sozinho.
--  * Quem vende pra oferta entrega o item do Inventário e recebe as moedas menos a taxa de 5%
--    (abaixo de 20 não paga; a taxa some). Quem ofertou recebe o item no Inventário.
--  * Dá pra vender só uma parte (ex.: a oferta quer 5, você tem 2: vende 2 e a oferta continua pelos outros 3).
--  * 2 horas de live pra usar, admin fora (pode tirar oferta, as moedas voltam), ninguém vende pra si mesmo.
--  * Até 10 ofertas de compra ativas por pessoa (fora os 10 anúncios), até 1.000 unidades por oferta.
--  * Preço máximo por unidade: 10.000.000 (Points e Cash) e 100.000 Rubini Coins. Total da oferta até 2 bilhões.
--  * Só dá pra ofertar item que existe no site (baús, chaves, boosts, auras e outfits/addons que alguém já tem).
-- =====================================================================

-- 1) Tabela das ofertas (o site não mexe direto: só pelas funções)
create table if not exists public.mercado_ofertas (
  id bigint generated always as identity primary key,
  comprador uuid not null references public.perfis(id) on delete cascade,
  item text not null,
  quantidade integer not null check (quantidade >= 0),          -- quantos ainda quer
  quantidade_inicial integer not null check (quantidade_inicial > 0),
  moeda text not null check (moeda in ('points', 'rubini_coins', 'gold_coins')),
  preco bigint not null check (preco > 0),                       -- quanto paga por 1 unidade
  estado text not null default 'ativo' check (estado in ('ativo', 'completa', 'cancelado', 'expirado', 'removido')),
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '7 days',
  fechado_em timestamptz
);
create index if not exists mercado_ofertas_ativas on public.mercado_ofertas (estado, item);
create index if not exists mercado_ofertas_comprador on public.mercado_ofertas (comprador, estado);
alter table public.mercado_ofertas enable row level security;
revoke all on public.mercado_ofertas from anon, authenticated;

-- a venda pra uma oferta fica no mesmo histórico das vendas do Mercado
alter table public.mercado_vendas add column if not exists oferta_id bigint references public.mercado_ofertas(id) on delete set null;

-- 2) Item que pode ser ofertado: baús/chaves conhecidos, boosts, auras, ou qualquer item que alguém já tenha
create or replace function public.mk_item_existe(p_item text)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.mk_item_ok(p_item) and (
    p_item ~ '^(bau|chave)-(comum|incomum|raro|epico|lendario|mitico|divulgador|madeira|pedra|bronze|ferro|prata|ouro|platina|diamante)$'
    or p_item ~ '^boost-(exp|(exp|cash)-(50|100)-(1|3)h)$'
    or p_item ~ '^aura-(fogo|energia|gelo|veneno|comum|incomum|raro|epico|lendario|mitico|madeira|pedra|bronze|ferro|prata|ouro|platina|diamante)$'
    or exists (select 1 from public.inventario where item = p_item)
    or exists (select 1 from public.mercado_anuncios where item = p_item));
$$;
revoke execute on function public.mk_item_existe(text) from public, anon, authenticated;

-- 3) Devolver o que venceu (agora também as ofertas de compra)
create or replace function public.mk_limpar()
returns void language plpgsql security definer set search_path = '' as $$
declare a record; p record; x jsonb; o record;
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
  -- 14/12: oferta de compra vencida: as moedas que sobraram voltam pra quem ofertou
  for o in select * from public.mercado_ofertas where estado = 'ativo' and expira_em < now() for update skip locked loop
    if o.quantidade > 0 then
      perform public.mk_moeda(o.comprador, o.moeda, o.preco * o.quantidade, 'Mercado: oferta de compra venceu (devolvido)');
    end if;
    update public.mercado_ofertas set estado = 'expirado', fechado_em = now() where id = o.id;
    perform public.mk_aviso(o.comprador, 'Sua oferta de compra de [' || o.item || '] venceu (7 dias). As moedas que sobraram voltaram pro seu saldo.');
  end loop;
end;
$$;
revoke execute on function public.mk_limpar() from public, anon, authenticated;

-- 4) Ver o Mercado (agora com as ofertas de compra)
create or replace function public.mercado_listar()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_anuncios jsonb; v_vendas jsonb; v_medias jsonb; v_ofertas jsonb; v_existem jsonb;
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
     where v.proposta_id is null
     order by v.criado_em desc limit 30) t;
  -- preço médio de cada item nos últimos 14 dias (por moeda)
  select coalesce(jsonb_object_agg(item || '|' || moeda, jsonb_build_object('media', media, 'vendas', n)), '{}'::jsonb) into v_medias from (
    select item, moeda, round(sum(total)::numeric / nullif(sum(quantidade), 0))::bigint as media, count(*) as n
      from public.mercado_vendas
     where proposta_id is null and criado_em > now() - interval '14 days' and quantidade > 0
     group by item, moeda) t;
  -- 14/12: ofertas de compra ativas (quem quer comprar o quê, e por quanto)
  select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'item', o.item, 'q', o.quantidade, 'moeda', o.moeda, 'preco', o.preco,
           'criado_em', o.criado_em, 'expira_em', o.expira_em, 'login', p.twitch_login, 'nome', coalesce(nullif(p.nome, ''), p.twitch_login),
           'meu', o.comprador = (select auth.uid())) order by o.preco desc, o.criado_em), '[]'::jsonb)
    into v_ofertas
    from public.mercado_ofertas o join public.perfis p on p.id = o.comprador
   where o.estado = 'ativo' and o.quantidade > 0;
  -- itens que já existem no site (pra escolher o que quer comprar): só o nome do item, sem dono
  select coalesce(jsonb_agg(item order by item), '[]'::jsonb) into v_existem from (
    select distinct item from public.inventario where public.mk_item_ok(item)
    union select distinct item from public.mercado_anuncios) t;
  return jsonb_build_object('ok', true, 'anuncios', v_anuncios, 'vendas', v_vendas, 'medias', v_medias,
    'ofertas', v_ofertas, 'existem', v_existem);
end;
$$;
revoke execute on function public.mercado_listar() from public;
grant execute on function public.mercado_listar() to anon, authenticated;

-- 5) As minhas coisas (agora com as minhas ofertas de compra)
create or replace function public.mercado_meu()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := (select auth.uid());
  v_recebidas jsonb; v_enviadas jsonb; v_hist jsonb; v_avisos jsonb; v_meus jsonb; v_nao bigint; v_ofertas jsonb;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;
  perform public.mk_limpar();
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'item', a.item, 'q', a.quantidade, 'q0', a.quantidade_inicial, 'moeda', a.moeda,
           'preco', a.preco, 'estado', a.estado, 'criado_em', a.criado_em, 'expira_em', a.expira_em) order by a.criado_em desc), '[]'::jsonb)
    into v_meus from public.mercado_anuncios a where a.vendedor = eu and a.estado = 'ativo';
  select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'item', o.item, 'q', o.quantidade, 'q0', o.quantidade_inicial, 'moeda', o.moeda,
           'preco', o.preco, 'criado_em', o.criado_em, 'expira_em', o.expira_em) order by o.criado_em desc), '[]'::jsonb)
    into v_ofertas from public.mercado_ofertas o where o.comprador = eu and o.estado = 'ativo';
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
    select jsonb_build_object('tipo', case when v.proposta_id is not null then 'troca' when v.vendedor = eu then 'venda' else 'compra' end, 'oferta', v.oferta_id is not null,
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
    'avisos', v_avisos, 'nao_vistos', v_nao, 'ofertas', v_ofertas);
end;
$$;
revoke execute on function public.mercado_meu() from public, anon;
grant execute on function public.mercado_meu() to authenticated;

-- 6) Criar oferta de compra: as moedas saem do saldo e ficam guardadas
create or replace function public.mercado_ofertar(p_item text, p_qtd integer, p_moeda text, p_preco bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare eu uuid := (select auth.uid()); erro text; v_id bigint; v_total bigint;
begin
  erro := public.mk_pode(eu);
  if erro is not null then return jsonb_build_object('ok', false, 'erro', erro); end if;
  if not public.mk_item_existe(p_item) then return jsonb_build_object('ok', false, 'erro', 'Esse item não pode ser negociado.'); end if;
  if p_moeda not in ('points', 'rubini_coins', 'gold_coins') then return jsonb_build_object('ok', false, 'erro', 'Escolha a moeda.'); end if;
  if coalesce(p_qtd, 0) < 1 or p_qtd > 1000 then return jsonb_build_object('ok', false, 'erro', 'Quantidade inválida (de 1 a 1.000).'); end if;
  if coalesce(p_preco, 0) < 1 or p_preco > public.mk_preco_max(p_moeda) then
    return jsonb_build_object('ok', false, 'erro', 'Preço inválido (máximo ' || public.mk_preco_max(p_moeda) || ' ' || public.mk_moeda_nome(p_moeda) || ').');
  end if;
  v_total := p_preco * p_qtd;
  if v_total > 2000000000 then return jsonb_build_object('ok', false, 'erro', 'Oferta grande demais: peça menos de uma vez.'); end if;
  perform 1 from public.perfis where id = eu for update;
  if (select count(*) from public.mercado_ofertas where comprador = eu and estado = 'ativo') >= 10 then
    return jsonb_build_object('ok', false, 'erro', 'Você já tem 10 ofertas de compra ativas. Cancele uma ou espere alguém vender.');
  end if;
  begin
    perform public.mk_moeda(eu, p_moeda, -v_total, 'Mercado: guardado na oferta de compra de ' || p_qtd || 'x [' || p_item || ']');
  exception when others then
    return jsonb_build_object('ok', false, 'erro', public.mk_moeda_nome(p_moeda) || ' insuficientes: a oferta precisa de ' || v_total || '.');
  end;
  insert into public.mercado_ofertas (comprador, item, quantidade, quantidade_inicial, moeda, preco)
    values (eu, p_item, p_qtd, p_qtd, p_moeda, p_preco) returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id,
    'saldos', (select jsonb_build_object('points', points, 'rubini_coins', rubini_coins, 'gold_coins', gold_coins) from public.perfis where id = eu));
end;
$$;
revoke execute on function public.mercado_ofertar(text, integer, text, bigint) from public, anon;
grant execute on function public.mercado_ofertar(text, integer, text, bigint) to authenticated;

-- 7) Cancelar oferta (dono) ou tirar oferta (admin): as moedas que sobraram voltam pro dono
create or replace function public.mercado_oferta_cancelar(p_id bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare eu uuid := (select auth.uid()); o public.mercado_ofertas; adm boolean; v_volta bigint;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;
  adm := exists (select 1 from public.admins where perfil_id = eu);
  select * into o from public.mercado_ofertas where id = p_id for update;
  if o.id is null or o.estado <> 'ativo' then return jsonb_build_object('ok', false, 'erro', 'Essa oferta não está mais ativa.'); end if;
  if o.comprador <> eu and not adm then return jsonb_build_object('ok', false, 'erro', 'Essa oferta não é sua.'); end if;
  v_volta := o.preco * o.quantidade;
  if v_volta > 0 then
    perform public.mk_moeda(o.comprador, o.moeda, v_volta, 'Mercado: oferta de compra ' ||
      case when o.comprador = eu then 'cancelada' else 'tirada pelo BNH' end || ' (devolvido)');
  end if;
  update public.mercado_ofertas set estado = case when o.comprador = eu then 'cancelado' else 'removido' end, fechado_em = now() where id = o.id;
  if o.comprador <> eu then
    perform public.mk_aviso(o.comprador, 'O BNH tirou uma oferta de compra sua do Mercado. As moedas voltaram pro seu saldo.');
  end if;
  return jsonb_build_object('ok', true, 'moeda', o.moeda, 'devolvido', v_volta,
    'saldos', (select jsonb_build_object('points', points, 'rubini_coins', rubini_coins, 'gold_coins', gold_coins) from public.perfis where id = eu));
end;
$$;
revoke execute on function public.mercado_oferta_cancelar(bigint) from public, anon;
grant execute on function public.mercado_oferta_cancelar(bigint) to authenticated;

-- 8) Vender pra uma oferta: o item sai do meu Inventário e vai pra quem ofertou; eu recebo as moedas guardadas (menos 5%)
create or replace function public.mercado_vender_oferta(p_id bigint, p_qtd integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := (select auth.uid()); erro text; o public.mercado_ofertas; v_total bigint; v_taxa bigint; v_tem integer;
begin
  erro := public.mk_pode(eu);
  if erro is not null then return jsonb_build_object('ok', false, 'erro', erro); end if;
  select * into o from public.mercado_ofertas where id = p_id for update;
  if o.id is null or o.estado <> 'ativo' or o.quantidade < 1 or o.expira_em < now() then
    return jsonb_build_object('ok', false, 'erro', 'Essa oferta não está mais valendo.');
  end if;
  if o.comprador = eu then return jsonb_build_object('ok', false, 'erro', 'Essa oferta é sua.'); end if;
  if coalesce(p_qtd, 0) < 1 then return jsonb_build_object('ok', false, 'erro', 'Quantidade inválida.'); end if;
  if p_qtd > o.quantidade then return jsonb_build_object('ok', false, 'erro', 'A oferta só quer mais ' || o.quantidade || '.'); end if;
  v_total := o.preco * p_qtd;
  v_taxa := public.mk_taxa(v_total);
  perform 1 from public.perfis where id in (eu, o.comprador) order by id for update;
  begin
    perform public.mk_tirar_item(eu, o.item, p_qtd);
  exception when others then
    return jsonb_build_object('ok', false, 'erro', 'Você não tem essa quantidade no Inventário.');
  end;
  perform public.dar_item(o.comprador, o.item, p_qtd);
  perform public.mk_moeda(eu, o.moeda, v_total - v_taxa,
    'Mercado: vendeu ' || p_qtd || 'x [' || o.item || '] pra oferta de ' || public.mk_login(o.comprador) || case when v_taxa > 0 then ' (taxa ' || v_taxa || ')' else '' end);
  update public.mercado_ofertas set quantidade = quantidade - p_qtd,
         estado = case when quantidade - p_qtd = 0 then 'completa' else 'ativo' end,
         fechado_em = case when quantidade - p_qtd = 0 then now() end
   where id = o.id;
  insert into public.mercado_vendas (oferta_id, vendedor, comprador, item, quantidade, moeda, total, taxa)
    values (o.id, eu, o.comprador, o.item, p_qtd, o.moeda, v_total, v_taxa);
  perform public.mk_aviso(o.comprador, public.mk_login(eu) || ' vendeu ' || p_qtd || 'x [' || o.item || '] pra sua oferta de compra. Já está no seu Inventário!');
  v_tem := coalesce((select quantidade from public.inventario where perfil_id = eu and item = o.item), 0);
  return jsonb_build_object('ok', true, 'item', o.item, 'q', p_qtd, 'total', v_total, 'taxa', v_taxa, 'moeda', o.moeda, 'item_tem', v_tem,
    'saldos', (select jsonb_build_object('points', points, 'rubini_coins', rubini_coins, 'gold_coins', gold_coins) from public.perfis where id = eu));
end;
$$;
revoke execute on function public.mercado_vender_oferta(bigint, integer) from public, anon;
grant execute on function public.mercado_vender_oferta(bigint, integer) to authenticated;

notify pgrst, 'reload schema';

-- Conferência: deve aparecer {"ok": true, ..., "ofertas": [], ...}
select public.mercado_listar();
