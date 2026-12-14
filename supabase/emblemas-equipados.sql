-- =====================================================================
-- EMBLEMAS EQUIPADOS (14/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql.
--
-- Cada pessoa escolhe até 5 emblemas para mostrar no perfil público (na Minha conta > Emblemas).
--  * Tabela perfil_emblemas_equipados: posição 1 a 5 + emblema.
--    Os emblemas que evoluem (Horas de live I..X e Level I..X) ficam guardados só como
--    'horas' / 'level': quando a pessoa sobe de nível, o emblema novo continua equipado no mesmo lugar.
--  * Função equipar_emblemas(lista): salva a lista inteira (até 5, na ordem). Só aceita emblemas que a pessoa tem.
--  * Função emblemas_do_perfil(login) passa a mandar 'equipado' (1 a 5, ou nada) em cada emblema.
-- =====================================================================

create table if not exists public.perfil_emblemas_equipados (
  perfil_id  uuid not null references public.perfis(id) on delete cascade,
  posicao    smallint not null check (posicao between 1 and 5),
  emblema    text not null,
  primary key (perfil_id, posicao)
);
alter table public.perfil_emblemas_equipados enable row level security;
revoke all on public.perfil_emblemas_equipados from anon, authenticated;

-- 'horas-7' -> 'horas', 'level-3' -> 'level'; os outros ficam iguais
create or replace function public.emblema_familia(p_id text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(coalesce(p_id, ''), '^(horas|level)-[0-9]+$', '\1');
$$;

-- Salva os emblemas equipados (lista na ordem em que aparecem no perfil; vazia = tira todos)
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
  -- tira repetidos, mantendo a ordem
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
    insert into public.perfil_emblemas_equipados (perfil_id, posicao, emblema) values (eu, i, public.emblema_familia(x));
  end loop;
  return jsonb_build_object('ok', true, 'equipados', to_jsonb(l));
end;
$$;
revoke execute on function public.equipar_emblemas(text[]) from public, anon;
grant execute on function public.equipar_emblemas(text[]) to authenticated;

-- Emblemas de um perfil (qualquer pessoa vê), agora com 'equipado' = posição 1 a 5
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
                                                                     where q.perfil_id = pid and q.emblema = public.emblema_familia(e.id))))
                                    order by pe.recebido_em, e.ordem), '[]'::jsonb)
            from public.perfil_emblemas pe join public.emblemas e on e.id = pe.emblema
           where pe.perfil_id = pid);
end;
$$;
revoke execute on function public.emblemas_do_perfil(text) from public;
grant execute on function public.emblemas_do_perfil(text) to anon, authenticated;
