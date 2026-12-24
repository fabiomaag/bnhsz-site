-- =====================================================================
-- EMBLEMAS EM CADA RANKING (24/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema: não apaga nem muda nada de ninguém, só lê.
-- Precisa ter rodado antes: emblemas-horas.sql e emblemas-chat.sql.
--
-- Os rankings de Horas assistidas e de Mensagens somam Twitch + Kick, mas os emblemas de horas e de
-- mensagens contam só a Twitch. Por isso o site pergunta aqui qual é o emblema de verdade de cada pessoa.
-- Devolve o nível mais alto (1 a 10) de cada login: {"fulano": 3, "ciclano": 1}. Quem não tem não aparece.
-- =====================================================================
create or replace function public.emblemas_do_ranking(p_categoria text, p_logins text[])
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  prefixo text := case p_categoria when 'horas' then 'horas-' when 'mensagens' then 'chat-' end;
begin
  if prefixo is null then raise exception 'Categoria inválida'; end if;
  return (
    select coalesce(jsonb_object_agg(x.login, x.nivel), '{}'::jsonb)
      from (select p.twitch_login as login, max(substring(pe.emblema from '[0-9]+$')::int) as nivel
              from public.perfis p
              join public.perfil_emblemas pe on pe.perfil_id = p.id
             where p.twitch_login = any (p_logins[1:100])
               and pe.emblema ~ ('^' || prefixo || '[0-9]+$')
             group by p.twitch_login) x);
end;
$$;
revoke execute on function public.emblemas_do_ranking(text, text[]) from public;
grant execute on function public.emblemas_do_ranking(text, text[]) to anon, authenticated;

notify pgrst, 'reload schema';

-- Conferência: deve aparecer uma linha escrito "Pronto"
select 'Pronto' as resultado, public.emblemas_do_ranking('horas', array[]::text[]) as teste;
