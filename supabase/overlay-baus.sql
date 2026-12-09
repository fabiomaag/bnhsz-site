-- =====================================================================
-- OVERLAY DE BAÚS NA LIVE (09/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema: não apaga nada.
-- Precisa ter rodado antes: baus-loja.sql (bau_aberturas), outfit.sql e auras.sql.
--
-- O que muda:
--  * A página do overlay (bnhsz.com.br/?overlay=baus, aberta no OBS) pergunta a cada poucos segundos
--    "alguém abriu baú?". Esta função responde com os baús abertos nos últimos 2 minutos:
--    nome da pessoa, qual baú, o prêmio e o outfit/aura dela (pra roleta desenhar igual ao site).
--  * Só leitura. Não mostra saldo, e-mail, inventário nem nada além disso.
-- =====================================================================

create or replace function public.overlay_baus(p_depois bigint default 0)
returns table (
  id bigint, nome text, bau_id text, tipo text, quantidade bigint, outfit text, addon integer,
  of_outfit text, of_sexo text, of_cores integer[], of_addons integer, of_aura text, aberto_em timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, coalesce(nullif(p.nome, ''), p.twitch_login, 'Alguém'), a.bau_id, a.tipo, a.quantidade, a.outfit, a.addon,
         p.outfit, p.outfit_sexo, p.outfit_cores, p.outfit_addons, p.aura, a.aberto_em
    from public.bau_aberturas a
    join public.perfis p on p.id = a.perfil_id
   where a.id > coalesce(p_depois, 0)
     and a.aberto_em > now() - interval '2 minutes'
   order by a.id
   limit 20;
$$;

revoke all on function public.overlay_baus(bigint) from public;
grant execute on function public.overlay_baus(bigint) to anon, authenticated;
