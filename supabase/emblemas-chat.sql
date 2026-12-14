-- =====================================================================
-- EMBLEMAS DE MENSAGENS NO CHAT DA LIVE (14/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql,
-- emblemas-equipados.sql e emblemas-equipar-sozinho.sql.
--
-- O servidor do site (o mesmo que lê o chat para os drops e o farm) passa a CONTAR as mensagens
-- que cada pessoa manda no chat da live do BNH e soma aqui de minuto em minuto.
-- A contagem é guardada pela conta da Twitch, então quem conversa no chat ANTES de criar conta no
-- site não perde nada: quando vincular a Twitch, recebe os emblemas que já tinha direito.
-- A Twitch não guarda o histórico de mensagens antigas, então a contagem começa no dia em que isto
-- for publicado.
--
-- 10 níveis (balão com faixa I a X):
--   I 10 · II 50 · III 100 · IV 250 · V 500 · VI 1.000 · VII 2.500 · VIII 5.000 · IX 10.000 · X 20.000 mensagens
-- Os emblemas ficam para SEMPRE: quem chega no nível II continua com o I, e assim por diante.
-- O BNH (admin) fica fora da contagem (a conta admin já recebe todos os emblemas sozinha).
-- =====================================================================

-- 1) Os 10 emblemas
insert into public.emblemas (id, nome, descricao, numero, ordem) values
  ('chat-1',  'Tagarela I',    'Mandei 10 mensagens no chat da live do BNH.',     'I',    51),
  ('chat-2',  'Tagarela II',   'Mandei 50 mensagens no chat da live do BNH.',     'II',   52),
  ('chat-3',  'Tagarela III',  'Mandei 100 mensagens no chat da live do BNH.',    'III',  53),
  ('chat-4',  'Tagarela IV',   'Mandei 250 mensagens no chat da live do BNH.',    'IV',   54),
  ('chat-5',  'Tagarela V',    'Mandei 500 mensagens no chat da live do BNH.',    'V',    55),
  ('chat-6',  'Tagarela VI',   'Mandei 1.000 mensagens no chat da live do BNH.',  'VI',   56),
  ('chat-7',  'Tagarela VII',  'Mandei 2.500 mensagens no chat da live do BNH.',  'VII',  57),
  ('chat-8',  'Tagarela VIII', 'Mandei 5.000 mensagens no chat da live do BNH.',  'VIII', 58),
  ('chat-9',  'Tagarela IX',   'Mandei 10.000 mensagens no chat da live do BNH.', 'IX',   59),
  ('chat-10', 'Tagarela X',    'Mandei 20.000 mensagens no chat da live do BNH.', 'X',    60)
on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao,
                               numero = excluded.numero, ordem = excluded.ordem;

-- 2) Contador de mensagens por conta da Twitch (só o servidor mexe)
create table if not exists public.chat_mensagens (
  twitch_id     text primary key,
  login         text,
  total         bigint not null default 0,
  atualizado_em timestamptz not null default now()
);
alter table public.chat_mensagens enable row level security;
revoke all on public.chat_mensagens from anon, authenticated;

-- 3) Confere quantas mensagens UMA pessoa mandou e dá os níveis que faltam
create or replace function public.atualizar_emblema_chat(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  n bigint;
begin
  if p_id is null or exists (select 1 from public.admins a where a.perfil_id = p_id) then return; end if;
  select coalesce(c.total, 0) into n
    from public.perfis p join public.chat_mensagens c on c.twitch_id = p.twitch_id
   where p.id = p_id;
  if coalesce(n, 0) < 10 then return; end if;
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  select p_id, 'chat-' || l.nivel, 'Mandou ' || replace(to_char(l.msgs, 'FM999,999'), ',', '.') || ' mensagens no chat'
    from (values (1, 10), (2, 50), (3, 100), (4, 250), (5, 500), (6, 1000), (7, 2500), (8, 5000), (9, 10000), (10, 20000)) as l(nivel, msgs)
   where l.msgs <= n
   order by l.nivel
  on conflict (perfil_id, emblema) do nothing;
end;
$$;
revoke execute on function public.atualizar_emblema_chat(uuid) from public, anon, authenticated;

-- 4) O servidor manda de minuto em minuto: [{"id":"<twitch_id>","login":"<login>","n":<mensagens>}, ...]
create or replace function public.somar_mensagens_chat(p_lista jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  x jsonb;
  pid uuid;
  qtd integer := 0;
begin
  for x in select * from jsonb_array_elements(coalesce(p_lista, '[]'::jsonb)) loop
    continue when coalesce(x->>'id', '') = '' or coalesce((x->>'n')::int, 0) <= 0;
    insert into public.chat_mensagens as c (twitch_id, login, total, atualizado_em)
    values (x->>'id', x->>'login', least((x->>'n')::int, 1000), now())
    on conflict (twitch_id) do update
      set total = c.total + excluded.total,
          login = coalesce(excluded.login, c.login),
          atualizado_em = now();
    select p.id into pid from public.perfis p where p.twitch_id = x->>'id';
    if pid is not null then perform public.atualizar_emblema_chat(pid); end if;
    pid := null;
    qtd := qtd + 1;
  end loop;
  return qtd;
end;
$$;
revoke execute on function public.somar_mensagens_chat(jsonb) from public, anon, authenticated;
grant execute on function public.somar_mensagens_chat(jsonb) to service_role;

-- 5) Quem vincula a Twitch depois (ou cria a conta depois) recebe o que já tinha direito
create or replace function public.gatilho_emblema_chat_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.twitch_id is not null then perform public.atualizar_emblema_chat(new.id); end if;
  return null;
end;
$$;
revoke execute on function public.gatilho_emblema_chat_perfil() from public, anon, authenticated;
drop trigger if exists conferir_emblema_chat on public.perfis;
create trigger conferir_emblema_chat after insert or update of twitch_id on public.perfis
  for each row execute function public.gatilho_emblema_chat_perfil();

notify pgrst, 'reload schema';

-- Conferência: quantas pessoas estão em cada nível (a conta admin aparece em todos)
select e.numero as nivel, e.descricao, count(pe.perfil_id) as pessoas
  from public.emblemas e left join public.perfil_emblemas pe on pe.emblema = e.id
 where e.id like 'chat-%' group by e.numero, e.descricao, e.ordem order by e.ordem;
