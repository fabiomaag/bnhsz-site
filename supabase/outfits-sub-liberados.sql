-- 07/12/2026: os outfits que eram "só de sub" ficam liberados para todo mundo.
-- Os de "Conquiste no site" (Nightmare, Brotherhood, Yalaharian, Warmaster, Wayfarer)
-- saíram do Set Outfit; aqui eles ficam trancados de vez (ninguém tem nenhum).
-- Pode rodar mais de uma vez sem problema.

update public.outfits
   set grupo = 'livre'
 where id in ('barbarian', 'druid', 'nobleman', 'oriental', 'summoner', 'warrior', 'wizard',
              'beggar', 'assassin', 'pirate', 'shaman', 'norseman', 'jester');
-- (Demon Hunter saiu do Set outfit em 07/12/2026: ver baus-por-horas.sql)

-- conferência: deve mostrar 18 outfits liberados (5 de antes + 13 que eram de sub)
select count(*) as outfits_liberados from public.outfits where grupo = 'livre';
