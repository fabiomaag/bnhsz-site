-- ===== Hunts do level 400 ao 1000+ (pedido do BNH em 24/12/2026) =====
-- Pode rodar várias vezes sem problema. Precisa ter rodado antes: hunts.sql e hunts-200-300.sql.
-- 3 hunts por faixa, todas liberam no mesmo level da faixa: MAIS EXP, MAIS CASH e EQUILIBRADA.
-- Ritmo (sem bônus de sub/chat, sempre na hunt de mais EXP da faixa):
--   200 -> 300 leva ~200 horas de live; 400 -> 500 leva o mesmo, e cada 100 levels seguintes levam 5% a mais:
--   400 -> 500: ~200 horas
--   500 -> 600: ~210 horas
--   600 -> 700: ~221 horas
--   700 -> 800: ~232 horas
--   800 -> 900: ~243 horas
--   900 -> 1000: ~255 horas
--   1000 -> 1100: ~268 horas
-- Equilibrada = ~94% da EXP e cash = ~87,5% da EXP da hunt de mais EXP; Cash sobe ~13% por faixa (mesma conta do 200 ao 300+).
-- Toda hunt de uma faixa dá mais EXP que qualquer hunt da faixa anterior.
-- Valores a cada 10 minutos de live assistida.

insert into public.hunts (id, faixa, nome, sprites, level_min, exp_bloco, cash_bloco, tipo) values
  (25, 'Level 400+', 'Naga Warrior, Naga Archer e Makara', 'naga-warrior,naga-archer,makara', 400, 840000, 9800, 'exp'),
  (26, 'Level 400+', 'Falcon Knight e Falcon Paladin', 'falcon-knight,falcon-paladin', 400, 735000, 14200, 'cash'),
  (27, 'Level 400+', 'Cobra Assassin, Cobra Scout e Cobra Vizier', 'cobra-assassin,cobra-scout,cobra-vizier', 400, 785000, 11900, 'equilibrada'),
  (28, 'Level 500+', 'Livraria de Energy', 'energetic-book,brain-squid,energuardian-of-tales', 500, 1195000, 11100, 'exp'),
  (29, 'Level 500+', 'Livraria de Ice', 'icecold-book,squid-warden,animated-feather', 500, 1045000, 16000, 'cash'),
  (30, 'Level 500+', 'Livraria de Fire', 'burning-book,rage-squid,guardian-of-tales', 500, 1120000, 13400, 'equilibrada'),
  (31, 'Level 600+', 'Spellreaper, Hellhunter e Brinebrute Inferniarch', 'spellreaper-inferniarch,hellhunter-inferniarch,brinebrute-inferniarch', 600, 1590000, 12500, 'exp'),
  (32, 'Level 600+', 'Bulltaur Brute, Alchemist e Forgepriest', 'bulltaur-brute,bulltaur-alchemist,bulltaur-forgepriest', 600, 1390000, 18100, 'cash'),
  (33, 'Level 600+', 'True Midnight, True Dawnfire e True Frost Flower Asura', 'true-midnight-asura,true-dawnfire-asura,true-frost-flower-asura', 600, 1490000, 15100, 'equilibrada'),
  (34, 'Level 700+', 'Gnomprona 1', 'undertaker,nighthunter,sulphider', 700, 2015000, 14100, 'exp'),
  (35, 'Level 700+', 'Gnomprona 3', 'hulking-prehemoth,sabretooth,emerald-tortoise', 700, 1765000, 20500, 'cash'),
  (36, 'Level 700+', 'Gnomprona 2', 'noxious-ripptor,mantosaurus,mercurial-menace', 700, 1890000, 17100, 'equilibrada'),
  (37, 'Level 800+', 'Soul War: Ebb and Flow', 'bony-sea-devil,capricious-phantom,turbulent-elemental', 800, 2470000, 15900, 'exp'),
  (38, 'Level 800+', 'Soul War: Claustrophobic Inferno', 'brachiodemon,infernal-demon,infernal-phantom', 800, 2160000, 23200, 'cash'),
  (39, 'Level 800+', 'Soul War: Rotten Wasteland', 'branchy-crawler,mould-phantom,rotten-golem', 800, 2315000, 19300, 'equilibrada'),
  (40, 'Level 900+', 'Rotten Blood: Gloom Pillars', 'darklight-construct,darklight-emitter,wandering-pillar,converter', 900, 2940000, 18000, 'exp'),
  (41, 'Level 900+', 'Soul War: Mirrored Nightmare', 'many-faces,distorted-phantom', 900, 2570000, 26200, 'cash'),
  (42, 'Level 900+', 'Soul War: Furious Crater', 'cloak-of-terror,vibrant-phantom,courage-leech', 900, 2755000, 21800, 'equilibrada'),
  (43, 'Level 1000+', 'Rotten Blood: Jaded Roots', 'bloated-man-maggot,oozing-corpus,mycobiontic-beetle,sopping-corpus', 1000, 3420000, 20300, 'exp'),
  (44, 'Level 1000+', 'Rotten Blood: Darklight Core', 'darklight-source,darklight-striker,darklight-matter,walking-pillar', 1000, 2990000, 29600, 'cash'),
  (45, 'Level 1000+', 'Rotten Blood: Putrefactory', 'rotten-man-maggot,sopping-carcass,oozing-carcass,meandering-mushroom', 1000, 3205000, 24600, 'equilibrada')
on conflict (id) do update set
  faixa = excluded.faixa, nome = excluded.nome, sprites = excluded.sprites, level_min = excluded.level_min,
  exp_bloco = excluded.exp_bloco, cash_bloco = excluded.cash_bloco, tipo = excluded.tipo;

-- Hunts de 300+ aceleradas (pedido do BNH em 24/12/2026): 300 -> 400 cai de ~318 para ~200 horas. O Cash não muda.
update public.hunts set exp_bloco = 510000 where id = 22;
update public.hunts set exp_bloco = 445000 where id = 23;
update public.hunts set exp_bloco = 480000 where id = 24;

-- Conferência: tem que aparecer 45 hunts
select count(*) as total_de_hunts, max(level_min) as maior_level from public.hunts;
