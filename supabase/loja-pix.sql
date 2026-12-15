-- =====================================================================
-- bnhsz.com.br: LOJA > PIX (trocar Points por dinheiro no PIX; o BNH paga à mão)
-- Pode rodar mais de uma vez sem problema.
-- Pra mudar preço ou estoque depois: troque os números da parte 1 e rode tudo de novo.
-- Precisa da loja, dos resgates (admins, sou_admin) e do Assista e ganhe (tabela assistido) já rodados antes.
--
-- Conta dos preços: 1.000 Rubini Coins = R$ 83  ->  1 RC = R$ 0,083  ->  1 RC = 100 Points.
-- O PIX paga 90% do valor das RC (1 em RC = 0,9 em PIX):
--   Points = valor do PIX / 0,9 / 0,083 x 100, arredondado pra cima de 100 em 100.
--   R$ 5 = 6.700 | R$ 10 = 13.400 | R$ 25 = 33.500 | R$ 50 = 67.000 Points
-- =====================================================================

-- 1) Ofertas de PIX (o preço e o estoque valem daqui, o site só mostra)
create table if not exists public.loja_pix (
  id text primary key,
  valor numeric(8,2) not null check (valor > 0),   -- quanto a pessoa recebe no PIX, em reais
  preco integer not null check (preco > 0),         -- em Points
  estoque integer check (estoque >= 0),             -- vazio = sem limite
  ordem integer not null default 0,
  ativo boolean not null default true                -- false = some da loja
);

insert into public.loja_pix (id, valor, preco, estoque, ordem, ativo) values
  ('pix-5',   5,  6700, null, 1, true),
  ('pix-10', 10, 13400, null, 2, true),
  ('pix-25', 25, 33500, null, 3, true),
  ('pix-50', 50, 67000, null, 4, true)
on conflict (id) do update
  set valor = excluded.valor, preco = excluded.preco, estoque = excluded.estoque,
      ordem = excluded.ordem, ativo = excluded.ativo;

alter table public.loja_pix enable row level security;
revoke insert, update, delete on public.loja_pix from anon, authenticated;
grant select on public.loja_pix to anon, authenticated;
drop policy if exists "Todos veem as ofertas de pix ativas" on public.loja_pix;
create policy "Todos veem as ofertas de pix ativas" on public.loja_pix
  for select to anon, authenticated using (ativo);

-- 2) Pedidos de PIX (só a própria pessoa e o admin enxergam; a chave PIX fica aqui)
create table if not exists public.pix_pedidos (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  twitch_login text,
  apelido text,
  oferta_id text not null,
  valor numeric(8,2) not null,
  preco integer not null,
  chave text not null,
  titular text not null,
  status text not null default 'pendente' check (status in ('pendente','pago','recusado')),
  criado_em timestamptz not null default now(),
  resolvido_em timestamptz
);
create index if not exists pix_pedidos_status_idx on public.pix_pedidos (status, criado_em desc);
alter table public.pix_pedidos enable row level security;
revoke all on public.pix_pedidos from anon;
revoke insert, update, delete on public.pix_pedidos from authenticated;
grant select on public.pix_pedidos to authenticated;
drop policy if exists "Ver os proprios pedidos de pix" on public.pix_pedidos;
create policy "Ver os proprios pedidos de pix" on public.pix_pedidos
  for select to authenticated
  using (perfil_id = (select auth.uid()) or (select public.sou_admin()));

-- 3) Trocar: confere 2 horas de live, saldo e estoque, tira os Points e guarda o pedido
create or replace function public.trocar_pix(p_oferta text, p_chave text, p_nome text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := (select auth.uid());
  o public.loja_pix;
  v_chave text := btrim(coalesce(p_chave, ''));
  v_nome text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
  v_points integer;
  v_login text;
  v_apelido text;
  v_minutos bigint;
  v_minimo integer := 120;  -- minutos de live assistida pra liberar (igual ao resgate de RC)
  v_texto text;
  v_pedido bigint;
begin
  if v_id is null then raise exception 'Entre com a Twitch primeiro'; end if;
  if length(v_chave) < 5 or length(v_chave) > 80 then raise exception 'Chave PIX inválida'; end if;
  if length(v_nome) < 3 or length(v_nome) > 60 then raise exception 'Nome inválido'; end if;

  select coalesce(sum(minutos), 0) into v_minutos from public.assistido where perfil_id = v_id;
  if v_minutos < v_minimo then
    raise exception 'Para trocar por PIX, assista pelo menos % horas de live (você tem % min)', v_minimo / 60, v_minutos;
  end if;

  select * into o from public.loja_pix where id = p_oferta and ativo for update;
  if o.id is null then raise exception 'Essa oferta não está à venda'; end if;
  if o.estoque is not null and o.estoque < 1 then raise exception 'Oferta esgotada'; end if;

  select points, twitch_login, nome into v_points, v_login, v_apelido
    from public.perfis where id = v_id for update;
  if v_points is null then raise exception 'Conta não encontrada'; end if;
  if v_points < o.preco then raise exception 'Points insuficientes'; end if;

  v_texto := 'PIX de R$ ' || replace(to_char(o.valor, 'FM999990.00'), '.', ',');
  update public.perfis set points = points - o.preco where id = v_id;
  if o.estoque is not null then
    update public.loja_pix set estoque = estoque - 1 where id = o.id;
  end if;
  insert into public.extrato (perfil_id, moeda, quantidade, motivo)
    values (v_id, 'points', -o.preco, 'Loja: ' || v_texto);
  insert into public.pix_pedidos (perfil_id, twitch_login, apelido, oferta_id, valor, preco, chave, titular)
    values (v_id, v_login, v_apelido, o.id, o.valor, o.preco, v_chave, v_nome)
    returning id into v_pedido;

  return jsonb_build_object('points', v_points - o.preco, 'pedido', v_pedido,
    'estoque', case when o.estoque is null then null else o.estoque - 1 end);
end;
$$;
revoke execute on function public.trocar_pix(text, text, text) from public, anon;
grant execute on function public.trocar_pix(text, text, text) to authenticated;

-- 4) Admin: marcar como pago ou recusar (devolve os Points e o estoque)
create or replace function public.marcar_pix(p_id bigint, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.pix_pedidos;
begin
  if not exists (select 1 from public.admins where perfil_id = (select auth.uid())) then
    raise exception 'Só o admin pode fazer isso';
  end if;
  if p_status not in ('pago','recusado') then raise exception 'Status inválido'; end if;
  select * into r from public.pix_pedidos where id = p_id for update;
  if r.id is null then raise exception 'Pedido não encontrado'; end if;
  if r.status <> 'pendente' then raise exception 'Esse pedido já foi resolvido'; end if;

  update public.pix_pedidos set status = p_status, resolvido_em = now() where id = p_id;

  if p_status = 'recusado' then
    update public.perfis set points = points + r.preco where id = r.perfil_id;
    update public.loja_pix set estoque = estoque + 1 where id = r.oferta_id and estoque is not null;
    insert into public.extrato (perfil_id, moeda, quantidade, motivo)
      values (r.perfil_id, 'points', r.preco,
              'Devolução: PIX de R$ ' || replace(to_char(r.valor, 'FM999990.00'), '.', ','));
  end if;
end;
$$;
revoke execute on function public.marcar_pix(bigint, text) from public, anon;
grant execute on function public.marcar_pix(bigint, text) to authenticated;

notify pgrst, 'reload schema';

-- 5) Conferência: devem aparecer as 4 ofertas.
select valor as reais, preco as points, estoque from public.loja_pix where ativo order by ordem;
