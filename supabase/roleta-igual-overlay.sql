-- =====================================================================
-- ROLETA IGUAL NO SITE E NO OVERLAY DA LIVE (17/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema: não apaga nada.
-- Precisa ter rodado antes: baus-loja.sql e overlay-baus.sql.
--
-- O que muda:
--  * Quando alguém abre um baú, o site manda junto um número (a "semente" da roleta) que decide
--    a ordem dos prêmios que passam na faixa. Esse número fica guardado na abertura do baú.
--  * O overlay da live (bnhsz.com.br/?overlay=baus) lê esse número e monta a faixa igualzinha.
--  * Não faz nenhum pedido a mais ao banco: o número vai junto com o pedido de abrir o baú.
--  * Não mexe no sorteio do prêmio: quem sorteia continua sendo o banco.
-- =====================================================================

alter table public.bau_aberturas add column if not exists roleta integer;

-- guarda a semente que o site mandou (cabeçalho x-roleta do pedido) na hora que a abertura é gravada
create or replace function public.bau_aberturas_roleta()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v text;
begin
  begin
    v := (current_setting('request.headers', true)::json) ->> 'x-roleta';
  exception when others then
    v := null;
  end;
  if new.roleta is null and v ~ '^[0-9]{1,9}$' then
    new.roleta := v::integer;
  end if;
  return new;
end;
$$;

drop trigger if exists guardar_roleta on public.bau_aberturas;
create trigger guardar_roleta before insert on public.bau_aberturas
  for each row execute function public.bau_aberturas_roleta();

-- overlay: mesma função de antes + a semente da roleta no fim
drop function if exists public.overlay_baus(bigint);
create function public.overlay_baus(p_depois bigint default 0)
returns table (
  id bigint, nome text, bau_id text, tipo text, quantidade bigint, outfit text, addon integer,
  of_outfit text, of_sexo text, of_cores integer[], of_addons integer, of_aura text, aberto_em timestamptz,
  roleta integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, coalesce(nullif(p.nome, ''), p.twitch_login, 'Alguém'), a.bau_id, a.tipo, a.quantidade, a.outfit, a.addon,
         p.outfit, p.outfit_sexo, p.outfit_cores, p.outfit_addons, p.aura, a.aberto_em, a.roleta
    from public.bau_aberturas a
    join public.perfis p on p.id = a.perfil_id
   where a.id > coalesce(p_depois, 0)
     and a.aberto_em > now() - interval '2 minutes'
   order by a.id
   limit 20;
$$;

revoke all on function public.overlay_baus(bigint) from public;
grant execute on function public.overlay_baus(bigint) to anon, authenticated;
