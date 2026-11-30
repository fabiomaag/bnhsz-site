-- =====================================================================
-- bnhsz.com.br: LOJA > PRÊMIOS (trocar Points por prêmios físicos)
-- Pode rodar mais de uma vez sem problema.
-- Pra mudar preço ou estoque depois: troque os números da parte 1 e rode tudo de novo.
-- Precisa da loja (loja.sql) e dos resgates (admins, sou_admin) já rodados antes.
-- =====================================================================

-- 1) Prêmios da loja (o preço e o estoque valem daqui, o site só mostra)
create table if not exists public.loja_premios (
  id text primary key,
  nome text not null,                 -- nome curto que aparece grande no cartão
  descricao text,                     -- nome completo do produto
  imagem text,                        -- link da foto
  preco integer not null check (preco > 0),   -- em Points
  estoque integer check (estoque >= 0),       -- vazio = sem limite
  ordem integer not null default 0,
  ativo boolean not null default true          -- false = some da loja
);

insert into public.loja_premios (id, nome, descricao, imagem, preco, estoque, ordem, ativo) values
  ('teclado-hyperx-mkw100', 'Teclado HyperX Alloy MKW100',
   'Teclado Mecânico Gamer HyperX Alloy MKW100, RGB, Switch Red, Full Size, US, Preto',
   'https://images.kabum.com.br/produtos/fotos/371586/teclado-mecanico-gamer-hyperx-alloy-mkw100-rgb-switch-red-full-size-us-preto-4p5e1aa-aba_1722882381_gg.jpg',
   232000, 1, 1, true),
  ('mouse-attack-shark-x11', 'Mouse Attack Shark X11',
   'Mouse Gamer sem Fio Attack Shark X11 com Base de Carregamento Magnético RGB, Tri-Mode, 22.000 DPI, 5 Botões, Preto',
   'https://images.kabum.com.br/produtos/fotos/904345/mouse-gamer-sem-fio-attack-shark-x11-com-dock-black_1767892101_gg.jpg',
   137000, 1, 2, true)
on conflict (id) do update
  set nome = excluded.nome, descricao = excluded.descricao, imagem = excluded.imagem,
      preco = excluded.preco, estoque = excluded.estoque, ordem = excluded.ordem, ativo = excluded.ativo;

alter table public.loja_premios enable row level security;
revoke insert, update, delete on public.loja_premios from anon, authenticated;
grant select on public.loja_premios to anon, authenticated;
drop policy if exists "Todos veem os premios ativos" on public.loja_premios;
create policy "Todos veem os premios ativos" on public.loja_premios
  for select to anon, authenticated using (ativo);

-- 2) Pedidos de prêmios (o BNH combina a entrega com a pessoa pela Twitch)
create table if not exists public.premio_pedidos (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  twitch_login text,
  apelido text,
  premio_id text not null,
  premio_nome text not null,
  preco integer not null,
  status text not null default 'pendente' check (status in ('pendente','enviado','recusado')),
  rastreio text,
  criado_em timestamptz not null default now(),
  resolvido_em timestamptz
);
create index if not exists premio_pedidos_status_idx on public.premio_pedidos (status, criado_em desc);
alter table public.premio_pedidos enable row level security;
revoke all on public.premio_pedidos from anon;
revoke insert, update, delete on public.premio_pedidos from authenticated;
grant select on public.premio_pedidos to authenticated;
drop policy if exists "Ver os proprios pedidos de premio" on public.premio_pedidos;
create policy "Ver os proprios pedidos de premio" on public.premio_pedidos
  for select to authenticated
  using (perfil_id = (select auth.uid()) or (select public.sou_admin()));

-- 3) Trocar: confere saldo e estoque, tira os Points e guarda o pedido
drop function if exists public.trocar_premio(text, jsonb);
create or replace function public.trocar_premio(p_premio text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := (select auth.uid());
  pr public.loja_premios;
  v_points integer;
  v_login text;
  v_apelido text;
  v_pedido bigint;
begin
  if v_id is null then raise exception 'Entre com a Twitch primeiro'; end if;

  select * into pr from public.loja_premios where id = p_premio and ativo for update;
  if pr.id is null then raise exception 'Esse prêmio não está à venda'; end if;
  if pr.estoque is not null and pr.estoque < 1 then raise exception 'Prêmio esgotado'; end if;

  select points, twitch_login, nome into v_points, v_login, v_apelido
    from public.perfis where id = v_id for update;
  if v_points is null then raise exception 'Conta não encontrada'; end if;
  if v_points < pr.preco then raise exception 'Points insuficientes'; end if;

  update public.perfis set points = points - pr.preco where id = v_id;
  if pr.estoque is not null then
    update public.loja_premios set estoque = estoque - 1 where id = pr.id;
  end if;
  insert into public.extrato (perfil_id, moeda, quantidade, motivo)
    values (v_id, 'points', -pr.preco, 'Loja: ' || pr.nome);
  insert into public.premio_pedidos (perfil_id, twitch_login, apelido, premio_id, premio_nome, preco)
    values (v_id, v_login, v_apelido, pr.id, pr.nome, pr.preco)
    returning id into v_pedido;

  return jsonb_build_object('points', v_points - pr.preco, 'pedido', v_pedido);
end;
$$;
revoke execute on function public.trocar_premio(text) from public, anon;
grant execute on function public.trocar_premio(text) to authenticated;

-- 4) Admin: marcar como enviado (com código de rastreio, se tiver) ou recusar (devolve os Points e o estoque)
create or replace function public.marcar_premio(p_id bigint, p_status text, p_rastreio text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.premio_pedidos;
begin
  if not exists (select 1 from public.admins where perfil_id = (select auth.uid())) then
    raise exception 'Só o admin pode fazer isso';
  end if;
  if p_status not in ('enviado','recusado') then raise exception 'Status inválido'; end if;
  select * into r from public.premio_pedidos where id = p_id for update;
  if r.id is null then raise exception 'Pedido não encontrado'; end if;
  if r.status <> 'pendente' then raise exception 'Esse pedido já foi resolvido'; end if;

  update public.premio_pedidos
     set status = p_status, resolvido_em = now(),
         rastreio = nullif(btrim(coalesce(p_rastreio, '')), '')
   where id = p_id;

  if p_status = 'recusado' then
    update public.perfis set points = points + r.preco where id = r.perfil_id;
    update public.loja_premios set estoque = estoque + 1 where id = r.premio_id and estoque is not null;
    insert into public.extrato (perfil_id, moeda, quantidade, motivo)
      values (r.perfil_id, 'points', r.preco, 'Devolução: ' || r.premio_nome);
  end if;
end;
$$;
revoke execute on function public.marcar_premio(bigint, text, text) from public, anon;
grant execute on function public.marcar_premio(bigint, text, text) to authenticated;

notify pgrst, 'reload schema';

-- 5) Conferência: devem aparecer o teclado e o mouse.
select nome, preco as points, estoque from public.loja_premios where ativo order by ordem;
