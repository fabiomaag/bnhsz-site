-- 15/12: emblemas de nível (Horas, Level, Tagarela, Convidei, Viewer de carteirinha, !resgatar, Fast Hands)
-- Quando o emblema "evoluía", a pessoa perdia os níveis de baixo; o emblemas-niveis-fixos.sql devolveu esses
-- níveis com a data de HOJE, e eles apareciam no perfil DEPOIS do nível mais alto (que tinha data antiga).
-- Este SQL acerta só isso: cada nível fica com a data do nível mais alto que a pessoa já tinha antes
-- (se for mais antiga). Assim o perfil mostra I, II, III... em ordem. Pode rodar mais de uma vez.
with niveis as (
  select perfil_id, emblema, recebido_em,
         substring(emblema from '^(.*)-[0-9]+$')            as familia,
         substring(emblema from '-([0-9]+)$')::int           as nivel
    from public.perfil_emblemas
   where emblema ~ '^(horas|level|chat|convite|dias|drops|fh-jogos|fh-pontos)-[0-9]+$'
), acerto as (
  select a.perfil_id, a.emblema,
         (select min(b.recebido_em) from niveis b
           where b.perfil_id = a.perfil_id and b.familia = a.familia and b.nivel >= a.nivel) as data_certa
    from niveis a
)
update public.perfil_emblemas pe
   set recebido_em = ac.data_certa
  from acerto ac
 where pe.perfil_id = ac.perfil_id and pe.emblema = ac.emblema
   and ac.data_certa < pe.recebido_em;
