-- =====================================================================
-- PERFIL PÚBLICO (08/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema: não apaga nada.
-- Precisa ter rodado antes: rankings.sql, auras.sql e baus-raridade-premios.sql.
-- ATENÇÃO (24/12): ninguém mais esconde o saldo. Se rodar este arquivo de novo, rode saldo-sempre-visivel.sql depois.
--
-- O que muda:
--  * Qualquer pessoa (mesmo sem entrar) pode abrir o perfil público de quem entrou no site com a Twitch:
--    foto, outfit atual com a aura, outfits e addons conquistados, auras, horas de live assistidas,
--    level, posição em cada ranking e o saldo (Points, Rubini Coins e Cash).
--  * O saldo pode ser escondido: caixinha "Esconder meu saldo" na Minha conta (coluna perfis.esconder_saldo).
--  * Ao lado do level aparecem os ícones das boosts que a pessoa tem ligadas.
--  * Comentário do perfil: a pessoa escreve na Minha conta (até 150 letras) e ele aparece no perfil público.
--  * Busca de perfis pelo nome (menu lateral) e o ranking passa a mandar o login de cada um
--    (pra abrir o perfil clicando no nome).
--  * Nunca mostra e-mail, extrato, inventário ou qualquer outra coisa da conta.
--  * Só para o admin (o BNH): o saldo aparece sempre (mesmo escondido) e o perfil ganha a aba Extrato
--    (o site lê o extrato direto, porque o admin já pode ver o extrato de todo mundo).
--    Saldo escondido abre oculto para o admin, com botão Mostrar/Ocultar.
-- =====================================================================

-- 1) Caixinha "Esconder meu saldo" (começa desmarcada: saldo aparece)
alter table public.perfis add column if not exists esconder_saldo boolean not null default false;

create or replace function public.salvar_esconder_saldo(p_esconder boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;
  update public.perfis set esconder_saldo = coalesce(p_esconder, false) where id = eu;
  return jsonb_build_object('ok', true, 'esconder_saldo', coalesce(p_esconder, false));
end;
$$;
revoke execute on function public.salvar_esconder_saldo(boolean) from public, anon;
grant execute on function public.salvar_esconder_saldo(boolean) to authenticated;

-- 1b) Comentário do perfil (a pessoa escreve na Minha conta; até 150 letras, aparece no perfil público)
alter table public.perfis add column if not exists comentario text;

create or replace function public.salvar_comentario(p_texto text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  t text := nullif(btrim(regexp_replace(coalesce(p_texto, ''), '\s+', ' ', 'g')), '');
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a sua conta da Twitch.'); end if;
  if length(t) > 150 then return jsonb_build_object('ok', false, 'erro', 'O comentário pode ter no máximo 150 letras.'); end if;
  update public.perfis set comentario = t where id = eu;
  return jsonb_build_object('ok', true, 'comentario', t);
end;
$$;
revoke execute on function public.salvar_comentario(text) from public, anon;
grant execute on function public.salvar_comentario(text) to authenticated;

-- 2) Posição de uma pessoa em cada ranking (mesmas regras do rankings.sql; o BNH/admin fica fora)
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
      from public.assistido a join public.perfis p on p.id = a.perfil_id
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
revoke execute on function public.posicoes_no_ranking(uuid) from public, anon, authenticated;

-- 3) O perfil público (procura pelo login da Twitch)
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

  select coalesce(sum(minutos), 0) into v_min from public.assistido where perfil_id = p.id;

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
revoke execute on function public.perfil_publico(text) from public;
grant execute on function public.perfil_publico(text) to anon, authenticated;

-- 4) Buscar perfis pelo nome (até 8 resultados; quem combina pelo começo do nome aparece primeiro)
create or replace function public.buscar_perfis(p_texto text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  t text := lower(trim(coalesce(p_texto, '')));
  res jsonb;
begin
  if length(t) < 2 then return '[]'::jsonb; end if;
  t := replace(replace(replace(t, '\', '\\'), '%', '\%'), '_', '\_');
  select coalesce(jsonb_agg(jsonb_build_object('login', x.twitch_login, 'nome', x.nome, 'foto', x.foto_url,
                                               'outfit', public.outfit_do_ranking(x.id))
                            order by x.comeca desc, x.nome), '[]'::jsonb)
    into res
    from (select p.id, p.twitch_login, p.foto_url,
                 coalesce(nullif(p.nome, ''), p.twitch_login) as nome,
                 (lower(coalesce(p.nome, '')) like t || '%' or lower(p.twitch_login) like t || '%') as comeca
            from public.perfis p
           where p.twitch_login is not null
             and (lower(coalesce(p.nome, '')) like '%' || t || '%' or lower(p.twitch_login) like '%' || t || '%')
           order by 5 desc, 4
           limit 8) x;
  return res;
end;
$$;
revoke execute on function public.buscar_perfis(text) from public;
grant execute on function public.buscar_perfis(text) to anon, authenticated;

-- 5) Rankings: igual ao de antes, mas manda também o login de cada um (pra abrir o perfil clicando no nome)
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
      from public.assistido a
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
revoke execute on function public.rankings(integer) from public;
grant execute on function public.rankings(integer) to anon, authenticated;

notify pgrst, 'reload schema';

-- Conferência: tem que aparecer o seu perfil (troque bnhsz pelo login que quiser ver)
select public.perfil_publico('bnhsz');
