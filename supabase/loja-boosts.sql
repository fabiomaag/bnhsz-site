-- =====================================================================
-- Loja > aba BOOSTS (08/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa de: hunts.sql e drops-twitch.sql já rodados.
--
--  * 8 boosts à venda, todas pagas em Rubini Coins:
--      EXP:  +50% 1h = 10 RC | +50% 3h = 25 RC | +100% 1h = 20 RC | +100% 3h = 50 RC
--      CASH: +50% 1h =  6 RC | +50% 3h = 15 RC | +100% 1h = 12 RC | +100% 3h = 30 RC
--  * O tempo é de LIVE ASSISTIDA (igual às boosts de antes e ao Boost de EXP do drop):
--    a cada 10 minutos assistidos a boost gasta 10 minutos. 1 hora = 6 blocos de 10 min, nunca mais.
--  * Boost de EXP só mexe na EXP; boost de Cash só mexe no Cash (já é assim no registrar_assistindo).
--  * As 4 boosts antigas (10 horas, exp-50/exp-100/cash-50/cash-100) saem da venda,
--    mas quem já tem uma ligada continua com ela até acabar, e os presentes da Season que dão
--    "Boost de 50%/100% de EXP" continuam funcionando.
--  * O Boost de EXP do drop do chat ('drop-exp-100') não muda.
-- =====================================================================

-- 1) As 8 boosts novas
insert into public.loja_boosts (id, nome, tipo, pct, moeda, preco, horas, ordem, ativo) values
  ('exp-50-1h',   '+50% EXP (1 hora)',    'exp',   50, 'rubini_coins', 10, 1, 1, true),
  ('exp-50-3h',   '+50% EXP (3 horas)',   'exp',   50, 'rubini_coins', 25, 3, 2, true),
  ('exp-100-1h',  '+100% EXP (1 hora)',   'exp',  100, 'rubini_coins', 20, 1, 3, true),
  ('exp-100-3h',  '+100% EXP (3 horas)',  'exp',  100, 'rubini_coins', 50, 3, 4, true),
  ('cash-50-1h',  '+50% Cash (1 hora)',   'cash',  50, 'rubini_coins',  6, 1, 5, true),
  ('cash-50-3h',  '+50% Cash (3 horas)',  'cash',  50, 'rubini_coins', 15, 3, 6, true),
  ('cash-100-1h', '+100% Cash (1 hora)',  'cash', 100, 'rubini_coins', 12, 1, 7, true),
  ('cash-100-3h', '+100% Cash (3 horas)', 'cash', 100, 'rubini_coins', 30, 3, 8, true)
on conflict (id) do update set
  nome = excluded.nome, tipo = excluded.tipo, pct = excluded.pct, moeda = excluded.moeda,
  preco = excluded.preco, horas = excluded.horas, ordem = excluded.ordem, ativo = excluded.ativo;

-- 2) As 4 antigas saem da venda (ficam no banco pra quem já tem ligada e pros presentes da Season)
update public.loja_boosts set ativo = false, ordem = 90 + ordem
  where id in ('exp-50', 'exp-100', 'cash-50', 'cash-100') and ativo;

-- 3) O site precisa ler também as que saíram da venda, pra mostrar "Boosts ativas" no Leveling.
--    (Comprar continua só as que estão à venda: o comprar_boost confere isso.)
drop policy if exists "Ver as boosts" on public.loja_boosts;
create policy "Ver as boosts" on public.loja_boosts for select to anon, authenticated using (true);

-- 4) Conferência: deve mostrar as 8 boosts novas, à venda, em ordem
select id, nome, tipo, pct, preco as preco_rc, horas from public.loja_boosts
  where ativo and id not like 'drop-%' order by ordem;
