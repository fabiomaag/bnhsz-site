-- ===== Hunts do level 200 ao 300+ (pedido do BNH em 09/12/2026) =====
-- Pode rodar várias vezes sem problema. Precisa ter rodado antes: hunts.sql.
-- 3 hunts por faixa (200, 250 e 300+), todas liberam no mesmo level da faixa.
-- A pessoa escolhe: uma dá MAIS EXP, outra MAIS CASH e outra é EQUILIBRADA.
-- Ritmo (sem bônus de sub/chat, sempre na hunt de mais EXP da faixa):
--   level 200 -> 250 em ~88 horas de live; 250 -> 300 em ~114 horas.
--   Toda hunt de uma faixa dá mais EXP que qualquer hunt da faixa anterior.
-- Valores a cada 10 minutos de live assistida.

-- 1) Etiqueta da hunt (exp, cash ou equilibrada); as hunts antigas ficam sem etiqueta
alter table public.hunts add column if not exists tipo text;

-- 2) As 9 hunts novas
insert into public.hunts (id, faixa, nome, sprites, level_min, exp_bloco, cash_bloco, tipo) values
  (16, 'Level 200 a 250', 'Midnight, Dawnfire e Frost Flower Asura e Hellspawn', 'midnight-asura,dawnfire-asura,frost-flower-asura,hellspawn', 200, 240000,  6800, 'exp'),
  (17, 'Level 200 a 250', 'Lumbering, Spiky e Menacing Carnivor',               'lumbering-carnivor,spiky-carnivor,menacing-carnivor',       200, 212000,  9800, 'cash'),
  (18, 'Level 200 a 250', 'Medusa, Serpent Spawn, Hydra e Eternal Guardian',    'medusa,serpent-spawn,hydra,eternal-guardian',               200, 225000,  8200, 'equilibrada'),
  (19, 'Level 250 a 300', 'Lava Golem, Weeper, Magma Crawler e Lost Berserker', 'lava-golem,weeper,magma-crawler,lost-berserker',            250, 275000,  7700, 'exp'),
  (20, 'Level 250 a 300', 'Frazzlemaw e Silencer',                              'frazzlemaw,silencer',                                       250, 245000, 11100, 'cash'),
  (21, 'Level 250 a 300', 'Choking Fear e Retching Horror',                     'choking-fear,retching-horror',                              250, 260000,  9300, 'equilibrada'),
  (22, 'Level 300+',      'Flimsy Lost Soul, Mean Lost Soul e Grim Reaper',     'flimsy-lost-soul,mean-lost-soul,grim-reaper',               300, 320000,  8700, 'exp'),
  (23, 'Level 300+',      'Guzzlemaw, Frazzlemaw e Silencer',                   'guzzlemaw,frazzlemaw,silencer',                             300, 280000, 12600, 'cash'),
  (24, 'Level 300+',      'Crazed Winter e Summer Vanguard e Rearguard',        'crazed-winter-vanguard,crazed-winter-rearguard,crazed-summer-vanguard,crazed-summer-rearguard', 300, 300000, 10500, 'equilibrada')
on conflict (id) do update set
  faixa = excluded.faixa, nome = excluded.nome, sprites = excluded.sprites, level_min = excluded.level_min,
  exp_bloco = excluded.exp_bloco, cash_bloco = excluded.cash_bloco, tipo = excluded.tipo;
