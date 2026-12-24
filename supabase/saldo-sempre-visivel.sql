-- =====================================================================
-- SALDO SEMPRE VISÍVEL NO PERFIL PÚBLICO (24/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema: não apaga saldo, conta nem item de ninguém.
-- Precisa ter rodado antes: perfil-publico.sql (já rodado em 08/12).
--
-- O que muda:
--  * Quem estava com o saldo escondido volta a mostrar o saldo no perfil público.
--  * A opção de esconder o saldo deixa de existir também no banco
--    (nem uma página antiga aberta consegue esconder de novo).
-- =====================================================================

drop function if exists public.salvar_esconder_saldo(boolean);

-- a coluna continua existindo (o perfil público ainda lê), mas fica sempre desligada
update public.perfis set esconder_saldo = false where esconder_saldo;

notify pgrst, 'reload schema';

-- conferência: tem que aparecer 0
select count(*) as saldos_escondidos from public.perfis where esconder_saldo;
