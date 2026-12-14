-- =====================================================================
-- DIVULGAÇÃO: 2 RANKINGS (14/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Precisa ter rodado antes: divulgacao.sql. Pode rodar de novo sem problema.
--
-- O ranking de divulgadores passa a ter 2 abas:
--   'vinculou' = quem trouxe mais gente que vinculou a Twitch no site pelo link (conta na hora do vínculo)
--   '5h'       = quem trouxe mais gente que vinculou E assistiu 5 horas (o ranking que já existia)
-- As metas 25/50/100 continuam contando só quem assistiu 5 horas. Admins continuam fora.
-- =====================================================================

drop function if exists public.ranking_divulgadores(integer);

create or replace function public.ranking_divulgadores(p_limite integer default 50, p_tipo text default '5h')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  lim integer := least(greatest(coalesce(p_limite, 50), 1), 100);
  so5h boolean := coalesce(p_tipo, '5h') <> 'vinculou';
  eu uuid := (select auth.uid());
  r jsonb; m jsonb;
begin
  with base as (
    select p.id, coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome') as nome, p.twitch_login as login, p.foto_url,
           count(*) filter (where i.chave_em is not null)::bigint as assistiram,
           count(*)::bigint as vinculados,
           max(i.chave_em) as ultimo_5h, max(i.criado_em) as ultimo_vinc, p.criado_em
      from public.indicacoes i
      join public.perfis p on p.id = i.divulgador
     where not exists (select 1 from public.admins a where a.perfil_id = p.id)
     group by p.id
  ), filtro as (
    select *, case when so5h then assistiram else vinculados end as valor,
              case when so5h then ultimo_5h else ultimo_vinc end as ultimo
      from base
  ), pos as (
    select *, row_number() over (order by valor desc, ultimo asc, criado_em asc) as posicao
      from filtro where valor > 0
  )
  select (select coalesce(jsonb_agg(jsonb_build_object('posicao', posicao, 'nome', nome, 'login', login, 'foto', foto_url,
            'outfit', public.outfit_do_ranking(id), 'valor', valor, 'vinculados', vinculados, 'assistiram', assistiram,
            'eu', id = eu) order by posicao), '[]'::jsonb)
            from pos where posicao <= lim),
         (select jsonb_build_object('posicao', posicao, 'valor', valor) from pos where id = eu)
    into r, m;
  return jsonb_build_object('lista', r, 'eu', m, 'tipo', case when so5h then '5h' else 'vinculou' end);
end;
$$;
revoke execute on function public.ranking_divulgadores(integer, text) from public;
grant execute on function public.ranking_divulgadores(integer, text) to anon, authenticated;
