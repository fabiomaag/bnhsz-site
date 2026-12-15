-- =====================================================================
-- Fast Hands: RESET do jogo (15/12). Rodar UMA vez, depois do fast-hands.sql.
--  * Apaga todas as partidas (zera o ranking, os recordes e as partidas jogadas).
--  * Tira os 20 emblemas do Fast Hands de todo mundo (também dos 5 equipados no perfil).
--    A conta do admin fica com os dela (o admin recebe todos os emblemas por padrão).
--  * O Cash que já foi ganho e os Points gastos para continuar NÃO voltam (ficam no extrato).
-- NÃO DÁ PARA DESFAZER.
-- =====================================================================
begin;
delete from public.perfil_emblemas_equipados e
 where e.emblema like 'fh-%'
   and not exists (select 1 from public.admins a where a.perfil_id = e.perfil_id);
delete from public.perfil_emblemas e
 where e.emblema like 'fh-%'
   and not exists (select 1 from public.admins a where a.perfil_id = e.perfil_id);
delete from public.fh_partidas;
commit;

-- Conferência: as duas linhas devem dar 0
select (select count(*) from public.fh_partidas) as partidas,
       (select count(*) from public.perfil_emblemas e where e.emblema like 'fh-%'
          and not exists (select 1 from public.admins a where a.perfil_id = e.perfil_id)) as emblemas_fast_hands;
