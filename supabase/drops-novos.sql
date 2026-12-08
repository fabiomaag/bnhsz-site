-- =====================================================================
-- Drops novos do chat da Twitch + bônus do Norseman (08/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa de: drops-twitch.sql, bonus-outfits.sql e
-- baus-raridade-premios.sql já rodados.
--
--  * Agora os drops também podem dar os Baús de Raridade (Comum, Incomum, Raro, Épico,
--    Lendário, Mítico) e as chaves deles. As chances ficam no servidor do site.
--  * Norseman completo (Addon 1 + Addon 2 aplicados): +1% de Cash a cada 10 min.
-- =====================================================================

-- 1) itens que podem cair no drop
create or replace function public.item_de_drop(p_item text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_item = 'boost-exp'
      or p_item in ('addon-1-jester', 'addon-2-jester')
      or p_item ~ '^(bau|chave)-(madeira|pedra|bronze|ferro|prata|ouro|platina|diamante|comum|incomum|raro|epico|lendario|mitico)$';
$$;

-- 2) Norseman full: +1% de Cash
insert into public.outfit_bonus (outfit, sexo, cash_pct, exp_pct, ordem) values
  ('norseman', null, 1, 0, 18)
on conflict (outfit, (coalesce(sexo, ''))) do update set cash_pct = excluded.cash_pct, exp_pct = excluded.exp_pct, ordem = excluded.ordem;

-- Conferência (tem que mostrar: true, true, 1.00)
select public.item_de_drop('bau-mitico') as bau_mitico_ok,
       public.item_de_drop('chave-comum') as chave_comum_ok,
       (select cash_pct from public.outfit_bonus where outfit = 'norseman') as norseman_cash;
