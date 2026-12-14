-- =====================================================================
-- TODOS OS EMBLEMAS NA CONTA DO BNH (ADMIN) (14/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql, emblemas-horas.sql,
-- emblemas-level.sql, divulgacao.sql, emblemas-equipados.sql e emblemas-equipar-sozinho.sql.
--
-- O que faz:
--  * A conta admin (bnhsz) recebe AGORA todos os emblemas que existem, inclusive todos os
--    níveis de Horas de live (I a X) e de Level (I a X).
--  * Todo emblema NOVO que for colocado na lista de emblemas vai sozinho para a conta admin.
--  * Os emblemas que "evoluem" continuam como antes para os espectadores (só o nível mais alto).
--    A conta admin já ficava fora dessas entregas, então nada do admin é apagado.
--  * "Tudo era mato" (prata 500 e bronze 1000): o admin ter esses emblemas NÃO conta como
--    "já entregue"; eles continuam saindo para os espectadores quando o ranking chegar a 500/1.000.
--  * Equipar: como o admin tem vários níveis de Horas/Level, ele pode equipar um nível específico
--    (ex.: Horas de live III). Para os espectadores nada muda.
-- =====================================================================

-- 1) Dá todos os emblemas para um admin
create or replace function public.dar_emblemas_ao_admin(p_admin uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  select p_admin, e.id, 'Conta admin'
    from public.emblemas e
   order by e.ordem, e.id
  on conflict (perfil_id, emblema) do nothing;
end;
$$;
revoke execute on function public.dar_emblemas_ao_admin(uuid) from public, anon, authenticated;

-- 2) Emblema novo na lista -> vai para todos os admins
create or replace function public.gatilho_emblema_novo_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  select a.perfil_id, new.id, 'Conta admin' from public.admins a
  on conflict (perfil_id, emblema) do nothing;
  return null;
end;
$$;
revoke execute on function public.gatilho_emblema_novo_admin() from public, anon, authenticated;
drop trigger if exists emblema_novo_admin on public.emblemas;
create trigger emblema_novo_admin after insert on public.emblemas
  for each row execute function public.gatilho_emblema_novo_admin();

-- 3) Se um dia entrar outro admin, ele também recebe todos
create or replace function public.gatilho_admin_novo_emblemas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.dar_emblemas_ao_admin(new.perfil_id);
  return null;
end;
$$;
revoke execute on function public.gatilho_admin_novo_emblemas() from public, anon, authenticated;
drop trigger if exists admin_novo_emblemas on public.admins;
create trigger admin_novo_emblemas after insert on public.admins
  for each row execute function public.gatilho_admin_novo_emblemas();

-- 4) "Tudo era mato": o admin ter o emblema não conta como "já entregue" (mesma função, só essa troca)
create or replace function public.entregar_emblemas_mato()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  faixa record;
  total integer;
begin
  if exists (select 1 from public.perfil_emblemas pe where pe.emblema = 'mato-500'
              and not exists (select 1 from public.admins ad where ad.perfil_id = pe.perfil_id))
     and exists (select 1 from public.perfil_emblemas pe where pe.emblema = 'mato-1000'
              and not exists (select 1 from public.admins ad where ad.perfil_id = pe.perfil_id)) then
    return;  -- os três já foram entregues
  end if;
  select count(*) into total from (
    select a.perfil_id from public.assistido a
     where not exists (select 1 from public.admins ad where ad.perfil_id = a.perfil_id)
     group by a.perfil_id having sum(a.minutos) > 0) x;
  for faixa in select * from (values ('mato', 100, 1), ('mato-500', 500, 500), ('mato-1000', 1000, 1000)) as f(emblema, ate, precisa) loop
    if total < faixa.precisa then continue; end if;
    if exists (select 1 from public.perfil_emblemas pe where pe.emblema = faixa.emblema
                and not exists (select 1 from public.admins ad where ad.perfil_id = pe.perfil_id)) then continue; end if;
    with base as (
      select p.id, sum(a.minutos)::bigint as valor, p.criado_em
        from public.assistido a
        join public.perfis p on p.id = a.perfil_id
       where not exists (select 1 from public.admins ad where ad.perfil_id = p.id)
       group by p.id
      having sum(a.minutos) > 0
    ), pos as (
      select id, row_number() over (order by valor desc, criado_em asc) as posicao from base
    )
    insert into public.perfil_emblemas (perfil_id, emblema, motivo)
    select id, faixa.emblema, 'Top ' || posicao || ' de Horas assistidas'
      from pos where posicao <= faixa.ate
    on conflict (perfil_id, emblema) do nothing;
  end loop;
end;
$$;
revoke execute on function public.entregar_emblemas_mato() from public, anon, authenticated;

-- 5) Equipar: quem tem vários níveis da mesma família (o admin) guarda o nível exato;
--    os espectadores (um nível só) continuam guardando só 'horas'/'level', como antes.
create or replace function public.equipar_emblemas(p_lista text[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  l text[];
  x text;
  i int := 0;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;
  select coalesce(array_agg(v order by o), '{}') into l
    from (select v, min(o) o from unnest(coalesce(p_lista, '{}')) with ordinality t(v, o)
           where v is not null group by v) s;
  if cardinality(l) > 5 then return jsonb_build_object('ok', false, 'erro', 'Dá pra equipar no máximo 5 emblemas.'); end if;
  foreach x in array l loop
    if not exists (select 1 from public.perfil_emblemas pe where pe.perfil_id = eu and pe.emblema = x) then
      return jsonb_build_object('ok', false, 'erro', 'Você não tem esse emblema.');
    end if;
  end loop;
  delete from public.perfil_emblemas_equipados where perfil_id = eu;
  foreach x in array l loop
    i := i + 1;
    insert into public.perfil_emblemas_equipados (perfil_id, posicao, emblema)
    values (eu, i, case when (select count(*) from public.perfil_emblemas pe
                               where pe.perfil_id = eu and public.emblema_familia(pe.emblema) = public.emblema_familia(x)) > 1
                        then x else public.emblema_familia(x) end);
  end loop;
  return jsonb_build_object('ok', true, 'equipados', to_jsonb(l));
end;
$$;
revoke execute on function public.equipar_emblemas(text[]) from public, anon;
grant execute on function public.equipar_emblemas(text[]) to authenticated;

-- 6) Emblemas de um perfil: equipado vale para o nível exato, ou (família) só para o nível mais alto
create or replace function public.emblemas_do_perfil(p_login text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  pid uuid;
begin
  select id into pid from public.perfis
   where lower(twitch_login) = lower(trim(coalesce(p_login, '')))
   order by criado_em limit 1;
  if pid is null then return '[]'::jsonb; end if;
  return (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', e.id, 'nome', e.nome, 'descricao', e.descricao,
                                                       'numero', e.numero, 'recebido_em', pe.recebido_em,
                                                       'equipado', (select min(q.posicao) from public.perfil_emblemas_equipados q
                                                                     where q.perfil_id = pid
                                                                       and (q.emblema = e.id
                                                                            or (q.emblema = public.emblema_familia(e.id)
                                                                                and q.emblema <> e.id
                                                                                and e.ordem = (select max(e2.ordem)
                                                                                                 from public.perfil_emblemas p2
                                                                                                 join public.emblemas e2 on e2.id = p2.emblema
                                                                                                where p2.perfil_id = pid
                                                                                                  and public.emblema_familia(e2.id) = q.emblema))))))
                                    order by pe.recebido_em, e.ordem), '[]'::jsonb)
            from public.perfil_emblemas pe join public.emblemas e on e.id = pe.emblema
           where pe.perfil_id = pid);
end;
$$;
revoke execute on function public.emblemas_do_perfil(text) from public;
grant execute on function public.emblemas_do_perfil(text) to anon, authenticated;

-- 7) Entrega agora todos os emblemas para a conta admin
select public.dar_emblemas_ao_admin(a.perfil_id) from public.admins a;

notify pgrst, 'reload schema';

-- Conferência: quantos emblemas existem e quantos a conta admin tem (os dois números devem ser iguais)
select p.twitch_login as conta_admin,
       (select count(*) from public.emblemas) as emblemas_que_existem,
       (select count(*) from public.perfil_emblemas pe where pe.perfil_id = a.perfil_id) as emblemas_da_conta
  from public.admins a join public.perfis p on p.id = a.perfil_id;
