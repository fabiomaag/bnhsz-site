-- =====================================================================
-- Fast Hands: RANKINGS COMPUTADOR E CELULAR + RESET DOS EMBLEMAS (21/12)
-- Rodar UMA vez, DEPOIS do fast-hands.sql novo (o arquivo da pasta guias já junta os dois).
--  * Tira de TODO MUNDO (também da conta admin) todos os emblemas do Fast Hands:
--    os 10 de pontos, os 10 de partidas e o Fast Hands God. Também dos 5 equipados no perfil.
--  * Desliga o Fast Hands God (ninguém ganha até ele voltar de outro jeito).
--  * As partidas antigas NÃO são apagadas (o Cash já ganho fica, o limite do dia continua certo),
--    mas não entram em nenhum dos 2 rankings novos nem dão emblema, porque não se sabe
--    se foram no computador ou no celular. Os rankings começam do zero.
-- NÃO DÁ PARA DESFAZER (os emblemas voltam jogando de novo).
-- =====================================================================
begin;
drop trigger if exists conferir_fh_god on public.fh_partidas;
delete from public.perfil_emblemas_equipados where emblema like 'fh-%';
delete from public.perfil_emblemas where emblema like 'fh-%';
commit;

notify pgrst, 'reload schema';

-- Conferência: as duas primeiras colunas devem dar 0; a última diz quantas partidas antigas ficaram fora dos rankings
select (select count(*) from public.perfil_emblemas where emblema like 'fh-%') as emblemas_fast_hands,
       (select count(*) from public.fh_partidas where aparelho is not null) as partidas_nos_rankings,
       (select count(*) from public.fh_partidas where aparelho is null) as partidas_antigas;
