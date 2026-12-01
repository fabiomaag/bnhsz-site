-- =====================================================================
-- bnhsz.com.br: ESTOQUE das ofertas de Rubini Coins da Loja (20.000 RC)
--   250 x 25 RC  =  6.250
--   125 x 50 RC  =  6.250
--    50 x 100 RC =  5.000
--    10 x 250 RC =  2.500
--   Total        = 20.000 Rubini Coins
-- ATENÇÃO: rodar de novo VOLTA o estoque pra esses números (serve pra repor).
-- =====================================================================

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

-- Quantidades
update public.loja_pacotes set estoque = 250 where id = 'rc-25';
update public.loja_pacotes set estoque = 125 where id = 'rc-50';
update public.loja_pacotes set estoque = 50  where id = 'rc-100';
update public.loja_pacotes set estoque = 10  where id = 'rc-250';

notify pgrst, 'reload schema';

-- Conferência: deve aparecer 20000 no total.
select id, quantidade, estoque, quantidade * estoque as total_rc,
       sum(quantidade * estoque) over () as total_geral
  from public.loja_pacotes where ativo order by ordem;
