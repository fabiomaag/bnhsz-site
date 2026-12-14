-- =====================================================================
-- Drops do chat: auras e boosts de 1 hora (14/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa de drops-novos.sql já rodado.
--
--  * Libera os itens novos que podem cair nos drops do chat: as 4 auras
--    (Fogo, Veneno, Energia, Gelo) e as boosts de 1 hora (EXP e Cash, +50% e +100%).
--    As chances ficam no servidor do site.
-- =====================================================================

create or replace function public.item_de_drop(p_item text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_item = 'boost-exp'
      or p_item in ('addon-1-jester', 'addon-2-jester')
      or p_item in ('aura-fogo', 'aura-veneno', 'aura-energia', 'aura-gelo')
      or p_item in ('boost-exp-50-1h', 'boost-exp-100-1h', 'boost-cash-50-1h', 'boost-cash-100-1h')
      or p_item ~ '^(bau|chave)-(madeira|pedra|bronze|ferro|prata|ouro|platina|diamante|comum|incomum|raro|epico|lendario|mitico)$';
$$;

-- Conferência (tem que mostrar: true, true, true)
select public.item_de_drop('aura-gelo') as aura_ok,
       public.item_de_drop('boost-cash-100-1h') as boost_ok,
       public.item_de_drop('chave-madeira') as madeira_ok;
