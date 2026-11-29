-- ===== Assista e ganhe: Points por tempo de live assistido =====
-- Pode rodar várias vezes sem problema.
-- Regra (escolhida em 29/11/2026, "Com bônus"):
--   a cada 10 minutos assistidos: 10 Points
--   quem é inscrito (sub) ganha em dobro: 20 Points
--   quem mandou mensagem no chat nesses 10 minutos ganha +5 Points
-- Pra mudar os números depois, é só mudar na tabela assista_config.

-- 1) Os números da regra (uma linha só)
create table if not exists public.assista_config (
  id integer primary key default 1 check (id = 1),
  minutos_por_bloco integer not null default 10,
  points_por_bloco integer not null default 10,
  multiplicador_sub integer not null default 2,
  bonus_chat integer not null default 5
);
insert into public.assista_config (id) values (1) on conflict (id) do nothing;

-- 2) Tempo assistido: uma linha por pessoa por live
create table if not exists public.assistido (
  perfil_id uuid not null references public.perfis(id) on delete cascade,
  live_id text not null,
  live_inicio timestamptz,
  minutos integer not null default 0,
  points integer not null default 0,
  falou_no_bloco boolean not null default false,
  ultimo_aviso timestamptz,
  extrato_id bigint references public.extrato(id) on delete set null,
  primary key (perfil_id, live_id)
);
create index if not exists assistido_live_idx on public.assistido (live_id, minutos desc);

alter table public.assista_config enable row level security;
alter table public.assistido enable row level security;

-- cada pessoa só vê o próprio tempo; todo mundo pode ver a regra
grant select on public.assistido to authenticated;
grant select on public.assista_config to anon, authenticated;
revoke insert, update, delete on public.assistido from anon, authenticated;
revoke insert, update, delete on public.assista_config from anon, authenticated;

drop policy if exists "Ver o proprio tempo" on public.assistido;
create policy "Ver o proprio tempo" on public.assistido
  for select to authenticated
  using ((select auth.uid()) = perfil_id);

drop policy if exists "Ver a regra" on public.assista_config;
create policy "Ver a regra" on public.assista_config
  for select to anon, authenticated using (true);

-- 3) O aviso "estou assistindo", chamado só pelo servidor do site (a cada 5 min)
create or replace function public.registrar_assistindo(
  p_perfil uuid, p_live_id text, p_live_inicio timestamptz, p_sub boolean, p_falou boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.assista_config;
  a public.assistido;
  ganho integer := 0;
  saldo integer;
begin
  select * into c from public.assista_config where id = 1;

  insert into public.assistido (perfil_id, live_id, live_inicio)
    values (p_perfil, p_live_id, p_live_inicio)
    on conflict (perfil_id, live_id) do nothing;

  select * into a from public.assistido
    where perfil_id = p_perfil and live_id = p_live_id for update;

  -- trava contra trapaça: no máximo um aviso a cada 4min30s, não importa quantas abas
  if a.ultimo_aviso is not null and now() - a.ultimo_aviso < interval '4 minutes 30 seconds' then
    return jsonb_build_object('contou', false, 'motivo', 'cedo', 'minutos', a.minutos, 'points_live', a.points);
  end if;

  a.minutos := a.minutos + 5;
  a.falou_no_bloco := a.falou_no_bloco or coalesce(p_falou, false);

  if a.minutos % c.minutos_por_bloco = 0 then
    ganho := c.points_por_bloco * (case when p_sub then c.multiplicador_sub else 1 end)
           + (case when a.falou_no_bloco then c.bonus_chat else 0 end);
    a.falou_no_bloco := false;
    a.points := a.points + ganho;

    update public.perfis set points = points + ganho where id = p_perfil;

    -- no extrato fica uma linha só por live, que vai somando
    if a.extrato_id is null then
      insert into public.extrato (perfil_id, moeda, quantidade, motivo)
        values (p_perfil, 'points', ganho,
                'Assistiu a live de ' || to_char(coalesce(p_live_inicio, now()) at time zone 'America/Sao_Paulo', 'DD/MM'))
        returning id into a.extrato_id;
    else
      update public.extrato set quantidade = quantidade + ganho where id = a.extrato_id;
    end if;
  end if;

  update public.assistido
    set minutos = a.minutos, points = a.points, falou_no_bloco = a.falou_no_bloco,
        ultimo_aviso = now(), extrato_id = a.extrato_id
    where perfil_id = p_perfil and live_id = p_live_id;

  select points into saldo from public.perfis where id = p_perfil;

  return jsonb_build_object('contou', true, 'minutos', a.minutos, 'points_live', a.points,
                            'ganho', ganho, 'saldo', saldo, 'sub', p_sub);
end;
$$;

-- ninguém pelo site pode chamar isso, só o servidor (com a chave secreta)
revoke execute on function public.registrar_assistindo(uuid, text, timestamptz, boolean, boolean) from public, anon, authenticated;
grant execute on function public.registrar_assistindo(uuid, text, timestamptz, boolean, boolean) to service_role;

-- 4) Resumo para a "Minha conta": tempo total e da última live
create or replace function public.meu_tempo_assistido()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'minutos_total', coalesce(sum(minutos), 0),
    'points_total', coalesce(sum(points), 0),
    'lives', count(*)
  ) from public.assistido where perfil_id = (select auth.uid());
$$;
grant execute on function public.meu_tempo_assistido() to authenticated;
