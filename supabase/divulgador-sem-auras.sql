-- 15/12/2026: Baú do Divulgador, menos auras.
-- Ficam (com a mesma chance de antes): Esmeralda 0,8%, Safira 0,6%, Arcana 0,4%, Celestial 0,2%,
--   Solar 0,5%, Boreal 0,3%, Prismática 0,1%.
-- Saem: Prata (1%), Mítica (0,1%), Bosque (1%), Rocha (0,9%), Forjada (0,8%), Aço (0,7%), Lunar (0,6%),
--   Fogo, Energia, Gelo e Veneno (0,5% cada) = 7,1% no total.
-- Esses 7,1% vão para os prêmios Comuns (500.000 Cash e 1.000.000 Cash), repartidos na mesma proporção:
--   500.000 Cash: 35% -> 39,87%     1.000.000 Cash: 16% -> 18,23%
-- Pode rodar mais de uma vez sem problema (na segunda vez não muda nada).
-- (a coluna chance está em DÉCIMOS de por cento: 399 = 39,9%). Quem já ganhou uma aura que saiu continua com ela.

do $$
declare
  sai text[] := array['aura-comum', 'aura-mitico', 'aura-madeira', 'aura-pedra', 'aura-bronze', 'aura-ferro', 'aura-prata',
                      'aura-fogo', 'aura-energia', 'aura-gelo', 'aura-veneno'];
  sobra numeric;
  comuns numeric;
begin
  select coalesce(sum(chance), 0) into sobra from public.bau_divulgador_premios where item = any(sai);
  if sobra = 0 then raise notice 'As auras já tinham saído. Nada mudou.'; return; end if;
  delete from public.bau_divulgador_premios where item = any(sai);
  -- Comum = 15% ou mais (150 décimos). A sobra é repartida na proporção de cada um.
  select sum(chance) into comuns from public.bau_divulgador_premios where chance >= 150;
  update public.bau_divulgador_premios set chance = round(chance + sobra * chance / comuns, 1) where chance >= 150;
  -- acerto de arredondamento no maior, pra fechar 100% certinho
  update public.bau_divulgador_premios set chance = chance + (1000 - (select sum(chance) from public.bau_divulgador_premios))
   where ordem = (select ordem from public.bau_divulgador_premios order by chance desc limit 1);
end $$;

-- Conferência: a lista tem que somar 100%
select coalesce(item_nome, tipo || ' ' || quantidade) as premio, round(chance / 10, 2) as "chance %", raridade
  from public.bau_divulgador_premios order by ordem;
select round(sum(chance) / 10, 2) as "total % (tem que dar 100)" from public.bau_divulgador_premios;
