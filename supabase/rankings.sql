-- =====================================================================
-- bnhsz.com.br: RANKINGS (pedido em 30/11/2026)
-- 3 rankings: nível da conta, horas assistidas e Points dropados.
-- Pode rodar de novo quantas vezes quiser: não apaga nada.
--
-- Quem é admin (o próprio BNH) fica fora dos rankings.
-- Mostra só nome e foto da Twitch (que já são públicos), nunca o e-mail.
-- =====================================================================

-- Points dropados = tudo que a pessoa já GANHOU de Points
-- (lives, baús, recompensas diárias...). Gastar na loja não diminui.
-- Devolução de prêmio recusado não conta, porque não é ganho novo.
create or replace function public.rankings(p_limite integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  lim integer := least(greatest(coalesce(p_limite, 50), 1), 100);
  eu uuid := (select auth.uid());
  r_nivel jsonb; r_horas jsonb; r_points jsonb;
  m_nivel jsonb; m_horas jsonb; m_points jsonb;
begin
  -- 1) nível da conta (EXP total)
  with base as (
    select p.id, coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome') as nome, p.foto_url,
           p.exp::bigint as valor, p.criado_em
      from public.perfis p
     where p.exp > 0
       and not exists (select 1 from public.admins a where a.perfil_id = p.id)
  ), pos as (
    select *, row_number() over (order by valor desc, criado_em asc) as posicao from base
  )
  select (select coalesce(jsonb_agg(jsonb_build_object('posicao', posicao, 'nome', nome, 'foto', foto_url,
            'valor', valor, 'level', public.level_da_exp(valor), 'eu', id = eu) order by posicao), '[]'::jsonb)
            from pos where posicao <= lim),
         (select jsonb_build_object('posicao', posicao, 'valor', valor, 'level', public.level_da_exp(valor))
            from pos where id = eu)
    into r_nivel, m_nivel;

  -- 2) horas assistidas (minutos de todas as lives)
  with base as (
    select p.id, coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome') as nome, p.foto_url,
           sum(a.minutos)::bigint as valor, p.criado_em
      from public.assistido a
      join public.perfis p on p.id = a.perfil_id
     where not exists (select 1 from public.admins ad where ad.perfil_id = p.id)
     group by p.id
    having sum(a.minutos) > 0
  ), pos as (
    select *, row_number() over (order by valor desc, criado_em asc) as posicao from base
  )
  select (select coalesce(jsonb_agg(jsonb_build_object('posicao', posicao, 'nome', nome, 'foto', foto_url,
            'valor', valor, 'eu', id = eu) order by posicao), '[]'::jsonb)
            from pos where posicao <= lim),
         (select jsonb_build_object('posicao', posicao, 'valor', valor) from pos where id = eu)
    into r_horas, m_horas;

  -- 3) Points dropados (soma de tudo que entrou de Points no extrato)
  with base as (
    select p.id, coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome') as nome, p.foto_url,
           sum(e.quantidade)::bigint as valor, p.criado_em
      from public.extrato e
      join public.perfis p on p.id = e.perfil_id
     where e.moeda = 'points' and e.quantidade > 0
       and coalesce(e.motivo, '') not like 'Devolução%'
       and not exists (select 1 from public.admins ad where ad.perfil_id = p.id)
     group by p.id
    having sum(e.quantidade) > 0
  ), pos as (
    select *, row_number() over (order by valor desc, criado_em asc) as posicao from base
  )
  select (select coalesce(jsonb_agg(jsonb_build_object('posicao', posicao, 'nome', nome, 'foto', foto_url,
            'valor', valor, 'eu', id = eu) order by posicao), '[]'::jsonb)
            from pos where posicao <= lim),
         (select jsonb_build_object('posicao', posicao, 'valor', valor) from pos where id = eu)
    into r_points, m_points;

  return jsonb_build_object(
    'nivel',  jsonb_build_object('lista', r_nivel,  'eu', m_nivel),
    'horas',  jsonb_build_object('lista', r_horas,  'eu', m_horas),
    'points', jsonb_build_object('lista', r_points, 'eu', m_points),
    'atualizado', now()
  );
end;
$$;
revoke execute on function public.rankings(integer) from public;
grant execute on function public.rankings(integer) to anon, authenticated;
