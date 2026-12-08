-- =====================================================================
-- EMBLEMAS (08/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema: não apaga nada e não dá emblema repetido.
-- Precisa ter rodado antes: perfil-publico.sql.
--
-- O que faz:
--  * Cria a lista de emblemas (tabela emblemas) e quem ganhou cada um (tabela perfil_emblemas),
--    com a data em que a pessoa recebeu.
--  * Função emblemas_do_perfil(login): qualquer pessoa vê os emblemas de um perfil (aba Emblemas
--    do perfil público e Minha conta).
--  * Cria o primeiro emblema, "Eu estava lá quando tudo era mato..." (I), e dá para as 100 primeiras
--    pessoas do ranking de Horas assistidas (mesma regra do Rankings: o BNH/admin fica fora).
--    Ele só é entregue UMA vez: se alguém já tiver esse emblema, rodar de novo não dá pra mais ninguém
--    (assim ele continua sendo só dos 100 primeiros, mesmo que o ranking mude depois).
-- =====================================================================

-- 1) Lista de emblemas
create table if not exists public.emblemas (
  id         text primary key,
  nome       text not null,
  descricao  text not null,
  numero     text not null default 'I',   -- o que vai escrito na faixa (número romano ou número)
  ordem      integer not null default 0,
  criado_em  timestamptz not null default now()
);
alter table public.emblemas enable row level security;
grant select on public.emblemas to anon, authenticated;
drop policy if exists "Ver os emblemas" on public.emblemas;
create policy "Ver os emblemas" on public.emblemas for select to anon, authenticated using (true);

-- 2) Quem ganhou cada emblema (uma vez só por pessoa)
create table if not exists public.perfil_emblemas (
  perfil_id    uuid not null references public.perfis(id) on delete cascade,
  emblema      text not null references public.emblemas(id) on delete cascade,
  recebido_em  timestamptz not null default now(),
  motivo       text,
  primary key (perfil_id, emblema)
);
alter table public.perfil_emblemas enable row level security;
revoke all on public.perfil_emblemas from anon;
revoke insert, update, delete on public.perfil_emblemas from authenticated;
grant select on public.perfil_emblemas to authenticated;
drop policy if exists "Ver os proprios emblemas" on public.perfil_emblemas;
create policy "Ver os proprios emblemas" on public.perfil_emblemas
  for select to authenticated using (perfil_id = (select auth.uid()));

-- 3) Emblemas de um perfil (pelo login da Twitch), do mais antigo pro mais novo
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
  return (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'nome', e.nome, 'descricao', e.descricao,
                                                       'numero', e.numero, 'recebido_em', pe.recebido_em)
                                    order by pe.recebido_em, e.ordem), '[]'::jsonb)
            from public.perfil_emblemas pe join public.emblemas e on e.id = pe.emblema
           where pe.perfil_id = pid);
end;
$$;
revoke execute on function public.emblemas_do_perfil(text) from public;
grant execute on function public.emblemas_do_perfil(text) to anon, authenticated;

-- 4) O primeiro emblema
insert into public.emblemas (id, nome, descricao, numero, ordem) values
  ('mato', 'Eu estava lá quando tudo era mato...',
   'Fui uma das 100 primeiras pessoas a participar do site na primeira semana após a criação.', '100', 1)
on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao,
                               numero = excluded.numero, ordem = excluded.ordem;

-- 5) Entrega para os 100 primeiros do ranking de Horas assistidas (só na primeira vez que rodar)
do $$
declare
  n integer;
begin
  if exists (select 1 from public.perfil_emblemas where emblema = 'mato') then
    raise notice 'O emblema já tinha sido entregue antes: ninguém novo recebeu.';
    return;
  end if;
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
  select id, 'mato', 'Top ' || posicao || ' de Horas assistidas (08/12)' from pos where posicao <= 100
  on conflict (perfil_id, emblema) do nothing;
  get diagnostics n = row_count;
  raise notice 'Emblema entregue para % pessoas.', n;
end;
$$;

notify pgrst, 'reload schema';

-- Conferência: quantas pessoas têm o emblema (tem que dar 100, ou menos se ainda não houver 100 no ranking)
select count(*) as pessoas_com_o_emblema, min(recebido_em) as entregue_em
  from public.perfil_emblemas where emblema = 'mato';
