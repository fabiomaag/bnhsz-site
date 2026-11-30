-- =====================================================================
-- bnhsz.com.br: BAÚS (página Baús) — pode rodar mais de uma vez sem problema.
-- Cria o inventário de baús e chaves e faz a recompensa diária dar
-- 1 chave do Baú Diário todo dia (junto com o presente do calendário).
-- =====================================================================

-- Inventário de baús e chaves de cada pessoa (página Baús).
-- item = 'bau-<tipo>' ou 'chave-<tipo>'. Só o banco mexe; cada pessoa só vê o próprio.
create table if not exists public.inventario (
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  item text not null,
  quantidade integer not null default 0 check (quantidade >= 0),
  atualizado_em timestamptz not null default now(),
  primary key (perfil_id, item)
);
alter table public.inventario enable row level security;
revoke all on public.inventario from anon;
revoke insert, update, delete on public.inventario from authenticated;
grant select on public.inventario to authenticated;
drop policy if exists "Ver o proprio inventario" on public.inventario;
create policy "Ver o proprio inventario" on public.inventario
  for select to authenticated using (perfil_id = (select auth.uid()) or (select public.sou_admin()));

-- 6) Abrir o presente de hoje: confere tudo no banco e dá o prêmio
create or replace function public.abrir_presente()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := (select auth.uid());
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  s public.seasons;
  p public.season_premios;
  v_ok uuid;
  v_dia integer;
  v_nomes jsonb := '{"points":"Points","rubini_coins":"Rubini Coins","gold_coins":"Cash"}';
begin
  if v_id is null then raise exception 'Entre com a Twitch primeiro'; end if;
  select * into s from public.seasons where v_hoje between inicio and fim order by inicio limit 1;
  if s.id is null then raise exception 'Nenhuma season rolando agora'; end if;

  -- trava a conta enquanto confere (dois cliques ao mesmo tempo não dão dois presentes)
  select id into v_ok from public.perfis where id = v_id for update;
  if v_ok is null then raise exception 'Conta não encontrada'; end if;

  if exists (select 1 from public.season_resgates where perfil_id = v_id and data = v_hoje) then
    raise exception 'Presente de hoje já aberto';
  end if;
  select count(*) + 1 into v_dia from public.season_resgates where perfil_id = v_id and season_id = s.id;
  select * into p from public.season_premios where season_id = s.id and dia = v_dia;
  if p.dia is null then raise exception 'Você já abriu todos os presentes da season'; end if;

  insert into public.season_resgates (perfil_id, season_id, dia, data, moeda, quantidade)
    values (v_id, s.id, v_dia, v_hoje, p.moeda, p.quantidade);
  update public.perfis set
    points       = points       + case when p.moeda = 'points'       then p.quantidade else 0 end,
    rubini_coins = rubini_coins + case when p.moeda = 'rubini_coins' then p.quantidade else 0 end,
    gold_coins   = gold_coins   + case when p.moeda = 'gold_coins'   then p.quantidade else 0 end
  where id = v_id;
  insert into public.extrato (perfil_id, moeda, quantidade, motivo)
    values (v_id, p.moeda, p.quantidade, s.nome || ': presente do Dia ' || v_dia);

  -- todo dia que abre o presente também ganha 1 chave do Baú Diário (pedido em 30/11/2026)
  insert into public.inventario (perfil_id, item, quantidade) values (v_id, 'chave-diario', 1)
    on conflict (perfil_id, item) do update set quantidade = public.inventario.quantidade + 1, atualizado_em = now();

  return (select jsonb_build_object('dia', v_dia, 'moeda', p.moeda, 'quantidade', p.quantidade,
                 'nome_moeda', v_nomes->>p.moeda, 'chave_diaria', 1,
                 'points', points, 'rubini_coins', rubini_coins, 'gold_coins', gold_coins)
            from public.perfis where id = v_id);
end;
$$;
revoke execute on function public.abrir_presente() from public, anon;
grant execute on function public.abrir_presente() to authenticated;

notify pgrst, 'reload schema';

-- Conferência: deve aparecer "inventario pronto".
select 'inventario pronto' as status, count(*) as contas_com_itens from (select distinct perfil_id from public.inventario) x;
