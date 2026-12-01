-- =====================================================================
-- bnhsz.com.br: RANKINGS (pedido em 30/11/2026)
-- 3 rankings: nível da conta, horas assistidas e Points dropados.
-- Pode rodar de novo quantas vezes quiser: não apaga nada.
--
-- Quem é admin (o próprio BNH) fica fora dos rankings.
-- Mostra só nome, foto da Twitch e o outfit escolhido no Set outfit
-- (o boneco aparece no pódio e na lista), nunca o e-mail.
-- =====================================================================

-- Outfit que aparece no ranking: o que a pessoa escolheu na Minha conta.
-- Se ela não pode mais usar (ex.: deixou de ser sub), aparece o Citizen,
-- e só aparecem os addons que ela conquistou para aquele sexo.
create or replace function public.outfit_do_ranking(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  p public.perfis;
  o public.outfits;
  po public.perfil_outfits;
  ad integer;
begin
  select * into p from public.perfis where id = p_id;
  if not found then return null; end if;
  select * into o from public.outfits where id = p.outfit;
  select * into po from public.perfil_outfits where perfil_id = p_id and outfit = p.outfit;
  if o.id is null or not (o.grupo = 'livre'
                          or (o.grupo = 'sub' and public.eh_sub(p_id))
                          or coalesce(po.tem_outfit, false)) then
    return jsonb_build_object('outfit', 'citizen', 'sexo', p.outfit_sexo, 'cores', to_jsonb(p.outfit_cores), 'addons', 0);
  end if;
  ad := coalesce(p.outfit_addons, 0) & public.addons_do_sexo(po.addons, p.outfit_sexo);
  return jsonb_build_object('outfit', p.outfit, 'sexo', p.outfit_sexo, 'cores', to_jsonb(p.outfit_cores), 'addons', ad);
end;
$$;
revoke execute on function public.outfit_do_ranking(uuid) from public, anon, authenticated;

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
            'outfit', public.outfit_do_ranking(id),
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
            'outfit', public.outfit_do_ranking(id),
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
            'outfit', public.outfit_do_ranking(id),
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
