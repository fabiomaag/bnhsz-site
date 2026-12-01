-- =====================================================================
-- bnhsz.com.br: LOJA (trocar Points por Rubini Coins)
-- Pode rodar mais de uma vez sem problema.
-- Pra mudar preços depois: troque os números da parte 1 e rode tudo de novo.
-- =====================================================================

-- 1) Pacotes da loja (o preço vale daqui, o site só mostra)
create table if not exists public.loja_pacotes (
  id text primary key,
  moeda text not null default 'rubini_coins' check (moeda in ('rubini_coins')),
  quantidade integer not null check (quantidade > 0),
  preco integer not null check (preco > 0),     -- em Points
  destaque text,                                -- etiqueta no cartão (ou vazio)
  ordem integer not null default 0,
  ativo boolean not null default true           -- false = some da loja
);

insert into public.loja_pacotes (id, quantidade, preco, destaque, ordem, ativo) values
  ('rc-25',   25,  2500, null,            1, true),
  ('rc-50',   50,  4750, null,            2, true),
  ('rc-100', 100,  9000, 'Mais pedido',   3, true),
  ('rc-250', 250, 21250, 'Melhor preço',  4, true)
on conflict (id) do update
  set quantidade = excluded.quantidade, preco = excluded.preco,
      destaque = excluded.destaque, ordem = excluded.ordem, ativo = excluded.ativo;

alter table public.loja_pacotes enable row level security;
revoke insert, update, delete on public.loja_pacotes from anon, authenticated;
grant select on public.loja_pacotes to anon, authenticated;
drop policy if exists "Todos veem os pacotes ativos" on public.loja_pacotes;
create policy "Todos veem os pacotes ativos" on public.loja_pacotes
  for select to anon, authenticated using (ativo);

-- 2) Histórico de compras
create table if not exists public.loja_compras (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  pacote_id text not null,
  moeda text not null,
  quantidade integer not null,
  preco integer not null,
  criado_em timestamptz not null default now()
);
create index if not exists loja_compras_perfil_idx on public.loja_compras (perfil_id, criado_em desc);
alter table public.loja_compras enable row level security;
revoke all on public.loja_compras from anon;
revoke insert, update, delete on public.loja_compras from authenticated;
grant select on public.loja_compras to authenticated;
drop policy if exists "Ver as proprias compras" on public.loja_compras;
create policy "Ver as proprias compras" on public.loja_compras
  for select to authenticated
  using (perfil_id = (select auth.uid()) or (select public.sou_admin()));

-- 3) Comprar: confere o saldo e o estoque, tira os Points e põe as Rubini Coins na hora
-- estoque vazio (null) = sem limite. Com número, cada compra tira 1 e no 0 fica "Esgotado".
alter table public.loja_pacotes add column if not exists estoque integer check (estoque is null or estoque >= 0);

create or replace function public.comprar_pacote(p_pacote text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := (select auth.uid());
  pk public.loja_pacotes;
  v_points integer;
  v_rubini integer;
begin
  if v_id is null then raise exception 'Entre com a Twitch primeiro'; end if;
  select * into pk from public.loja_pacotes where id = p_pacote and ativo for update;
  if pk.id is null then raise exception 'Esse pacote não está à venda'; end if;
  if pk.estoque is not null and pk.estoque < 1 then raise exception 'Pacote esgotado'; end if;

  select points, rubini_coins into v_points, v_rubini
    from public.perfis where id = v_id for update;
  if v_points is null then raise exception 'Conta não encontrada'; end if;
  if v_points < pk.preco then raise exception 'Points insuficientes'; end if;

  if pk.estoque is not null then
    update public.loja_pacotes set estoque = estoque - 1 where id = pk.id;
  end if;
  update public.perfis
     set points = points - pk.preco, rubini_coins = rubini_coins + pk.quantidade
   where id = v_id;
  insert into public.extrato (perfil_id, moeda, quantidade, motivo) values
    (v_id, 'points', -pk.preco, 'Loja: ' || pk.quantidade || ' Rubini Coins'),
    (v_id, 'rubini_coins', pk.quantidade, 'Compra na loja');
  insert into public.loja_compras (perfil_id, pacote_id, moeda, quantidade, preco)
    values (v_id, pk.id, pk.moeda, pk.quantidade, pk.preco);

  return jsonb_build_object('points', v_points - pk.preco, 'rubini_coins', v_rubini + pk.quantidade,
                            'estoque', case when pk.estoque is null then null else pk.estoque - 1 end);
end;
$$;
revoke execute on function public.comprar_pacote(text) from public, anon;
grant execute on function public.comprar_pacote(text) to authenticated;

notify pgrst, 'reload schema';

-- 4) Conferência: deve aparecer a lista de pacotes.
select quantidade as rubini_coins, preco as points, estoque, destaque from public.loja_pacotes where ativo order by ordem;
