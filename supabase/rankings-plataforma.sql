-- =====================================================================
-- RANKINGS POR PLATAFORMA (24/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Precisa ter rodado antes: perfil-publico.sql, divulgacao-2-rankings.sql, ranking-emblemas.sql e kick.sql.
-- Pode rodar de novo sem problema: não apaga nem muda nenhum dado, só lê.
--
-- 1) Filtro "Plataforma" da página Rankings (Kick ou Twitch), nas 5 categorias:
--    * Horas assistidas e Points dropados: só o que foi ganho assistindo a live NAQUELA plataforma
--      (Points de baús, recompensas diárias etc. não são de nenhuma: aparecem só em "Todas").
--    * Nível da conta, Divulgadores e Emblemas são da conta inteira: a pontuação é a mesma de sempre
--      e aparece só quem já assistiu a live naquela plataforma.
-- 2) "Todas": as horas assistidas passam a somar Twitch + Kick (antes era só Twitch), também no Top 5 e no
--    perfil público, que mostram o mesmo ranking. Baús, emblemas de horas e o "Tempo assistido" da Minha conta NÃO mudam.
-- Admins continuam fora. Desempates iguais aos de cada ranking.
-- =====================================================================

-- 1) Os 5 rankings de uma plataforma
create or replace function public.rankings_plataforma(p_plataforma text, p_limite integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  lim integer := least(greatest(coalesce(p_limite, 50), 1), 100);
  eu uuid := (select auth.uid());
  r jsonb;
begin
  if p_plataforma is null or p_plataforma not in ('twitch', 'kick') then
    raise exception 'Plataforma inválida';
  end if;

  with tempo as (
    select t.perfil_id, sum(t.minutos)::bigint as minutos, sum(t.points)::bigint as points
      from (select perfil_id, minutos, points from public.assistido where p_plataforma = 'twitch'
            union all
            select perfil_id, minutos, points from public.assistido_kick where p_plataforma = 'kick') t
     group by t.perfil_id
    having sum(t.minutos) > 0
  ), pessoas as (
    select p.id, coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome') as nome, p.twitch_login as login, p.foto_url,
           p.exp::bigint as exp, p.criado_em, t.minutos, t.points
      from tempo t
      join public.perfis p on p.id = t.perfil_id
     where not exists (select 1 from public.admins a where a.perfil_id = p.id)
  ), valores as (
    select 'nivel' as cat, id, exp as valor, null::timestamptz as ultimo from pessoas
    union all
    select 'horas', id, minutos, null from pessoas
    union all
    select 'points', id, points, null from pessoas
    union all
    select 'divulgadores', i.divulgador, count(*), max(i.criado_em)
      from public.indicacoes i join pessoas on pessoas.id = i.divulgador group by i.divulgador
    union all
    select 'emblemas', pe.perfil_id, count(*), max(pe.recebido_em)
      from public.perfil_emblemas pe join pessoas on pessoas.id = pe.perfil_id group by pe.perfil_id
  ), pos as (
    select v.cat, v.valor, q.id, q.nome, q.login, q.foto_url,
           row_number() over (partition by v.cat order by v.valor desc, v.ultimo asc, q.criado_em asc) as posicao
      from valores v join pessoas q on q.id = v.id
     where v.valor > 0
  ), listas as (
    select cat, jsonb_build_object('lista', jsonb_agg(
             jsonb_build_object('posicao', posicao, 'nome', nome, 'login', login, 'foto', foto_url,
               'outfit', public.outfit_do_ranking(id), 'valor', valor, 'eu', id = eu)
             || case cat when 'nivel' then jsonb_build_object('level', public.level_da_exp(valor))
                         when 'emblemas' then jsonb_build_object('emblemas', public.emblemas_equipados_ids(id))
                         else '{}'::jsonb end
             order by posicao)) as dados
      from pos where posicao <= lim group by cat
  )
  select jsonb_build_object('nivel', '{"lista":[]}'::jsonb, 'horas', '{"lista":[]}'::jsonb, 'points', '{"lista":[]}'::jsonb,
                            'divulgadores', '{"lista":[]}'::jsonb, 'emblemas', '{"lista":[]}'::jsonb)
         || coalesce((select jsonb_object_agg(cat, dados) from listas), '{}'::jsonb)
    into r;
  return r;
end;
$$;
revoke execute on function public.rankings_plataforma(text, integer) from public;
grant execute on function public.rankings_plataforma(text, integer) to anon, authenticated;

-- 2) Horas = Twitch + Kick no ranking geral (página Rankings em "Todas" e Top 5).
--    Igual à do perfil-publico.sql; só mudou de onde vêm os minutos.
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
  with base as (
    select p.id, coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome') as nome, p.twitch_login as login, p.foto_url,
           p.exp::bigint as valor, p.criado_em
      from public.perfis p
     where p.exp > 0
       and not exists (select 1 from public.admins a where a.perfil_id = p.id)
  ), pos as (
    select *, row_number() over (order by valor desc, criado_em asc) as posicao from base
  )
  select (select coalesce(jsonb_agg(jsonb_build_object('posicao', posicao, 'nome', nome, 'login', login, 'foto', foto_url,
            'outfit', public.outfit_do_ranking(id),
            'valor', valor, 'level', public.level_da_exp(valor), 'eu', id = eu) order by posicao), '[]'::jsonb)
            from pos where posicao <= lim),
         (select jsonb_build_object('posicao', posicao, 'valor', valor, 'level', public.level_da_exp(valor))
            from pos where id = eu)
    into r_nivel, m_nivel;

  with base as (
    select p.id, coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome') as nome, p.twitch_login as login, p.foto_url,
           sum(a.minutos)::bigint as valor, p.criado_em
      from (select perfil_id, minutos from public.assistido union all select perfil_id, minutos from public.assistido_kick) a
      join public.perfis p on p.id = a.perfil_id
     where not exists (select 1 from public.admins ad where ad.perfil_id = p.id)
     group by p.id
    having sum(a.minutos) > 0
  ), pos as (
    select *, row_number() over (order by valor desc, criado_em asc) as posicao from base
  )
  select (select coalesce(jsonb_agg(jsonb_build_object('posicao', posicao, 'nome', nome, 'login', login, 'foto', foto_url,
            'outfit', public.outfit_do_ranking(id),
            'valor', valor, 'eu', id = eu) order by posicao), '[]'::jsonb)
            from pos where posicao <= lim),
         (select jsonb_build_object('posicao', posicao, 'valor', valor) from pos where id = eu)
    into r_horas, m_horas;

  with base as (
    select p.id, coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome') as nome, p.twitch_login as login, p.foto_url,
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
  select (select coalesce(jsonb_agg(jsonb_build_object('posicao', posicao, 'nome', nome, 'login', login, 'foto', foto_url,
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

-- 3) O mesmo na posição mostrada no perfil público...
create or replace function public.posicoes_no_ranking(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r_nivel jsonb; r_horas jsonb; r_points jsonb;
begin
  if exists (select 1 from public.admins a where a.perfil_id = p_id) then
    return jsonb_build_object('admin', true);
  end if;

  with base as (
    select p.id, p.exp::bigint as valor, p.criado_em from public.perfis p
     where p.exp > 0 and not exists (select 1 from public.admins a where a.perfil_id = p.id)
  ), pos as (select *, row_number() over (order by valor desc, criado_em asc) as posicao from base)
  select jsonb_build_object('posicao', posicao, 'valor', valor, 'total', (select count(*) from base))
    into r_nivel from pos where id = p_id;

  with base as (
    select p.id, sum(a.minutos)::bigint as valor, p.criado_em
      from (select perfil_id, minutos from public.assistido union all select perfil_id, minutos from public.assistido_kick) a join public.perfis p on p.id = a.perfil_id
     where not exists (select 1 from public.admins ad where ad.perfil_id = p.id)
     group by p.id having sum(a.minutos) > 0
  ), pos as (select *, row_number() over (order by valor desc, criado_em asc) as posicao from base)
  select jsonb_build_object('posicao', posicao, 'valor', valor, 'total', (select count(*) from base))
    into r_horas from pos where id = p_id;

  with base as (
    select p.id, sum(e.quantidade)::bigint as valor, p.criado_em
      from public.extrato e join public.perfis p on p.id = e.perfil_id
     where e.moeda = 'points' and e.quantidade > 0
       and coalesce(e.motivo, '') not like 'Devolução%'
       and not exists (select 1 from public.admins ad where ad.perfil_id = p.id)
     group by p.id having sum(e.quantidade) > 0
  ), pos as (select *, row_number() over (order by valor desc, criado_em asc) as posicao from base)
  select jsonb_build_object('posicao', posicao, 'valor', valor, 'total', (select count(*) from base))
    into r_points from pos where id = p_id;

  return jsonb_build_object('admin', false, 'nivel', r_nivel, 'horas', r_horas, 'points', r_points);
end;
$$;

-- 4) ...e nas "Horas de live assistidas" do perfil público
create or replace function public.perfil_publico(p_login text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  p public.perfis;
  eu uuid := (select auth.uid());
  v_min bigint;
  v_outfits jsonb;
  v_auras jsonb;
  v_boosts jsonb;
  v_admin boolean := coalesce(public.sou_admin(), false);
begin
  p_login := lower(trim(coalesce(p_login, '')));
  if p_login = '' then return jsonb_build_object('ok', false, 'erro', 'Perfil não encontrado.'); end if;
  select * into p from public.perfis where lower(twitch_login) = p_login order by criado_em limit 1;
  if not found then return jsonb_build_object('ok', false, 'erro', 'Perfil não encontrado.'); end if;

  select coalesce(sum(a.minutos), 0) into v_min
    from (select perfil_id, minutos from public.assistido union all select perfil_id, minutos from public.assistido_kick) a
   where a.perfil_id = p.id;

  -- outfits e addons que a pessoa conquistou (os básicos que todo mundo tem sem addon não entram)
  select coalesce(jsonb_agg(jsonb_build_object('outfit', po.outfit, 'tem', po.tem_outfit, 'addons', po.addons)
                            order by o.ordem), '[]'::jsonb)
    into v_outfits
    from public.perfil_outfits po join public.outfits o on o.id = po.outfit
   where po.perfil_id = p.id and (po.tem_outfit or po.addons > 0);

  select coalesce(jsonb_agg(pa.aura order by au.ordem), '[]'::jsonb)
    into v_auras
    from public.perfil_auras pa join public.auras au on au.id = pa.aura
   where pa.perfil_id = p.id;

  -- boosts ligadas agora (aparecem ao lado do level)
  select coalesce(jsonb_agg(jsonb_build_object('boost', ba.boost_id, 'minutos', ba.minutos_restantes) order by ba.boost_id), '[]'::jsonb)
    into v_boosts
    from public.boosts_ativos ba
   where ba.perfil_id = p.id and ba.minutos_restantes > 0;

  return jsonb_build_object(
    'ok', true,
    'boosts', v_boosts,
    'login', p.twitch_login,
    'nome', coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome'),
    'foto', p.foto_url,
    'desde', p.criado_em,
    'comentario', p.comentario,
    'eu', p.id = eu,
    'outfit', public.outfit_do_ranking(p.id),
    'exp', p.exp,
    'level', public.level_da_exp(p.exp),
    'minutos', v_min,
    'rankings', public.posicoes_no_ranking(p.id),
    'outfits', v_outfits,
    'auras', v_auras,
    'admin_ve', v_admin,
    'id', case when v_admin then p.id end,
    'saldo_escondido', p.esconder_saldo,
    'saldo', case when p.esconder_saldo and not v_admin then null
                  else jsonb_build_object('points', p.points, 'rubini_coins', p.rubini_coins, 'gold_coins', p.gold_coins) end
  );
end;
$$;

revoke execute on function public.posicoes_no_ranking(uuid) from public, anon, authenticated;
revoke execute on function public.rankings(integer) from public;
grant execute on function public.rankings(integer) to anon, authenticated;
revoke execute on function public.perfil_publico(text) from public;
grant execute on function public.perfil_publico(text) to anon, authenticated;

notify pgrst, 'reload schema';
