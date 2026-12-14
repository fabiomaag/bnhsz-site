-- =====================================================================
-- RANKING DE EMBLEMAS (14/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Precisa ter rodado antes: emblemas.sql. Pode rodar de novo sem problema.
--
-- Nova aba "Emblemas" na página Rankings: quem tem mais emblemas na conta.
-- Conta cada emblema que a pessoa tem (cada nível conta 1). Admins ficam fora.
-- Empate: fica na frente quem chegou primeiro nessa quantidade.
-- (A aba "Divulgadores" usa o ranking_divulgadores que já existe, sem SQL novo.)
-- 14/12 22:52: cada pessoa vem também com os 5 emblemas equipados no perfil ('emblemas', na ordem).
-- Precisa ter rodado antes: emblemas-equipados.sql e emblemas-admin.sql.
-- =====================================================================

-- Os emblemas equipados de uma pessoa, na ordem (1 a 5), com o mesmo jeito do perfil público:
-- equipou 'horas'/'level' (família) = mostra o nível mais alto que tem; equipou o id exato = mostra ele.
create or replace function public.emblemas_equipados_ids(p_perfil uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'nome', x.nome) order by x.posicao), '[]'::jsonb)
    from (
      select distinct on (q.posicao) q.posicao, e.id, e.nome
        from public.perfil_emblemas_equipados q
        join public.perfil_emblemas pe on pe.perfil_id = q.perfil_id
        join public.emblemas e on e.id = pe.emblema
       where q.perfil_id = p_perfil
         and (q.emblema = e.id or q.emblema = public.emblema_familia(e.id))
       order by q.posicao, (q.emblema = e.id) desc, e.ordem desc
    ) x;
$$;
revoke execute on function public.emblemas_equipados_ids(uuid) from public, anon, authenticated;

create or replace function public.ranking_emblemas(p_limite integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  lim integer := least(greatest(coalesce(p_limite, 50), 1), 100);
  eu uuid := (select auth.uid());
  r jsonb; m jsonb;
begin
  with base as (
    select p.id, coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome') as nome, p.twitch_login as login, p.foto_url,
           count(*)::bigint as valor, max(pe.recebido_em) as ultimo, p.criado_em
      from public.perfil_emblemas pe
      join public.perfis p on p.id = pe.perfil_id
     where not exists (select 1 from public.admins a where a.perfil_id = p.id)
     group by p.id
  ), pos as (
    select *, row_number() over (order by valor desc, ultimo asc, criado_em asc) as posicao
      from base where valor > 0
  )
  select (select coalesce(jsonb_agg(jsonb_build_object('posicao', posicao, 'nome', nome, 'login', login, 'foto', foto_url,
            'outfit', public.outfit_do_ranking(id), 'valor', valor, 'eu', id = eu,
            'emblemas', public.emblemas_equipados_ids(id)) order by posicao), '[]'::jsonb)
            from pos where posicao <= lim),
         (select jsonb_build_object('posicao', posicao, 'valor', valor) from pos where id = eu)
    into r, m;
  return jsonb_build_object('lista', r, 'eu', m);
end;
$$;
revoke execute on function public.ranking_emblemas(integer) from public;
grant execute on function public.ranking_emblemas(integer) to anon, authenticated;

notify pgrst, 'reload schema';
