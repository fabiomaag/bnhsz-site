-- =====================================================================
-- RANKINGS DE BAÚS ABERTOS, MENSAGENS NA LIVE E OUTFITS COMPLETAS (24/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Precisa ter rodado antes: emblemas-chat.sql, bonus-auras-outfits.sql, kick.sql e rankings-plataforma.sql.
-- Pode rodar de novo sem problema: não apaga nem muda nada de ninguém.
--
-- 3 categorias novas na página Rankings:
--  * Baús abertos: todo baú que a pessoa já abriu no site, desde o começo.
--  * Mensagens: mensagens no chat da Twitch (contadas desde 14/12) + no chat da Kick (contadas a
--    partir de agora, de quem ligou a conta da Kick no site). No máximo 1 a cada 3 segundos por pessoa.
--  * Outfits completas: outfits com Addon 1 + Addon 2 aplicados na conta (male ou female; cada outfit conta 1).
--    Os Retro, que não têm addon, contam só de ter. Addon parado no Inventário não conta.
-- Filtro Plataforma: mensagens = só as daquele chat; baús e outfits são da conta inteira e aparece só quem
-- já assistiu a live naquela plataforma. Admins ficam fora.
-- =====================================================================

-- 1) Contador de mensagens do chat da Kick (só o servidor mexe)
create table if not exists public.chat_mensagens_kick (
  kick_id       bigint primary key,
  login         text,
  total         bigint not null default 0,
  atualizado_em timestamptz not null default now()
);
alter table public.chat_mensagens_kick enable row level security;
revoke all on public.chat_mensagens_kick from anon, authenticated;

-- 2) O servidor manda de minuto em minuto: [{"id":"<kick_id>","login":"<login>","n":<mensagens>}, ...]
create or replace function public.somar_mensagens_kick(p_lista jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  x jsonb;
  qtd integer := 0;
begin
  for x in select * from jsonb_array_elements(coalesce(p_lista, '[]'::jsonb)) loop
    continue when coalesce(x->>'id', '') !~ '^\d+$' or coalesce((x->>'n')::int, 0) <= 0;
    insert into public.chat_mensagens_kick as c (kick_id, login, total)
    values ((x->>'id')::bigint, x->>'login', least((x->>'n')::int, 1000))
    on conflict (kick_id) do update
      set total = c.total + excluded.total,
          login = coalesce(excluded.login, c.login),
          atualizado_em = now();
    qtd := qtd + 1;
  end loop;
  return qtd;
end;
$$;
revoke execute on function public.somar_mensagens_kick(jsonb) from public, anon, authenticated;
grant execute on function public.somar_mensagens_kick(jsonb) to service_role;

-- 3) Um ranking por vez (o site só pede quando a pessoa escolhe a categoria).
--    Empate: na frente quem chegou primeiro.
create or replace function public.ranking_extra(p_categoria text, p_plataforma text default 'todas', p_limite integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  lim integer := least(greatest(coalesce(p_limite, 50), 1), 100);
  plat text := coalesce(p_plataforma, 'todas');
  eu uuid := (select auth.uid());
  r jsonb; m jsonb;
begin
  if p_categoria is null or p_categoria not in ('baus', 'mensagens', 'outfits') then
    raise exception 'Categoria inválida';
  end if;
  if plat not in ('todas', 'twitch', 'kick') then
    raise exception 'Plataforma inválida';
  end if;

  with valores as (
    select b.perfil_id, count(*)::bigint as valor, max(b.aberto_em) as ultimo
      from public.bau_aberturas b
     where p_categoria = 'baus'
     group by b.perfil_id
    union all
    select t.perfil_id, sum(t.total)::bigint, max(t.atualizado_em)
      from (select p.id as perfil_id, c.total, c.atualizado_em
              from public.chat_mensagens c join public.perfis p on p.twitch_id = c.twitch_id
             where p_categoria = 'mensagens' and plat in ('todas', 'twitch')
            union all
            select p.id, k.total, k.atualizado_em
              from public.chat_mensagens_kick k join public.perfis p on p.kick_id = k.kick_id
             where p_categoria = 'mensagens' and plat in ('todas', 'kick')) t
     group by t.perfil_id
    union all
    select po.perfil_id, count(*)::bigint, max(po.ganho_em)
      from public.perfil_outfits po
     where p_categoria = 'outfits'
       and (public.addons_do_sexo(po.addons, 'male') = 3
            or public.addons_do_sexo(po.addons, 'female') = 3
            or (po.tem_outfit and exists (select 1 from public.outfit_bonus b where b.outfit = po.outfit and b.so_outfit)))
     group by po.perfil_id
  ), pos as (
    select p.id, coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome') as nome, p.twitch_login as login, p.foto_url, v.valor,
           row_number() over (order by v.valor desc, v.ultimo asc, p.criado_em asc) as posicao
      from valores v
      join public.perfis p on p.id = v.perfil_id
     where v.valor > 0
       and not exists (select 1 from public.admins a where a.perfil_id = p.id)
       and (plat = 'todas' or p_categoria = 'mensagens'
            or (plat = 'twitch' and exists (select 1 from public.assistido a where a.perfil_id = p.id and a.minutos > 0))
            or (plat = 'kick' and exists (select 1 from public.assistido_kick a where a.perfil_id = p.id and a.minutos > 0)))
  )
  select (select coalesce(jsonb_agg(jsonb_build_object('posicao', posicao, 'nome', nome, 'login', login, 'foto', foto_url,
            'outfit', public.outfit_do_ranking(id), 'valor', valor, 'eu', id = eu) order by posicao), '[]'::jsonb)
            from pos where posicao <= lim),
         (select jsonb_build_object('posicao', posicao, 'valor', valor) from pos where id = eu)
    into r, m;
  return jsonb_build_object('lista', r, 'eu', m);
end;
$$;
revoke execute on function public.ranking_extra(text, text, integer) from public;
grant execute on function public.ranking_extra(text, text, integer) to anon, authenticated;

notify pgrst, 'reload schema';

-- Conferência: quantas pessoas aparecem em cada ranking novo (até 100)
select c.nome as ranking, jsonb_array_length(public.ranking_extra(c.id, 'todas', 100)->'lista') as pessoas
  from (values ('baus', 'Baús abertos'), ('mensagens', 'Mensagens na live'), ('outfits', 'Outfits completas')) as c(id, nome);
