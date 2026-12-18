-- =====================================================================
-- EMBLEMA "SEXTOU BB!" (18/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql e admin-painel.sql.
--
-- Emblema MANUAL: ninguém ganha sozinho. O BNH manda pela página Admin > Enviar > Emblemas.
-- =====================================================================

insert into public.emblemas (id, nome, descricao, numero, ordem) values
  ('sextou', 'SEXTOU BB!',
   'Tomou uma com o bnh na sexta-feira! Emblema dado só pra quem tomou uma com o bnh na sexta-feira.',
   '', 108)
on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao,
                               numero = excluded.numero, ordem = excluded.ordem;
