-- =====================================================================
-- Boosts: juntar o tempo (08/12/2026)
-- Rode este arquivo no Supabase (SQL Editor > New query > colar > Run), DEPOIS do loja-boosts.sql.
-- Pode rodar de novo sem problema.
--
--  * Cada pessoa tem no máximo UMA boost de +50% e UMA de +100% de EXP, e o mesmo no Cash.
--    Máximo: +150% de EXP e +150% de Cash.
--  * Comprou outra igual por cima (ex.: tinha +50% EXP 1h e comprou +50% EXP 3h):
--    não liga uma segunda, só soma o tempo na que já está ligada (fica 4h).
--  * Vale pra tudo que liga boost: Loja, Boost de EXP do drop do chat (é +100% EXP)
--    e presentes da Season.
--  * Quem já tem boosts repetidas ligadas agora tem o tempo juntado numa só.
-- =====================================================================

-- 1) As 4 "vagas" de boost (não são vendidas; só guardam o tempo de cada pessoa)
insert into public.loja_boosts (id, nome, tipo, pct, moeda, preco, horas, ordem, ativo) values
  ('ativo-exp-50',   'Boost +50% EXP',   'exp',   50, 'rubini_coins', 1, 1, 95, false),
  ('ativo-exp-100',  'Boost +100% EXP',  'exp',  100, 'rubini_coins', 1, 1, 96, false),
  ('ativo-cash-50',  'Boost +50% Cash',  'cash',  50, 'rubini_coins', 1, 1, 97, false),
  ('ativo-cash-100', 'Boost +100% Cash', 'cash', 100, 'rubini_coins', 1, 1, 98, false)
on conflict (id) do update set
  nome = excluded.nome, tipo = excluded.tipo, pct = excluded.pct, ordem = excluded.ordem, ativo = false;

-- 2) Toda boost que for ligada vai pra vaga do seu tipo e porcentagem (e o tempo soma)
create or replace function public.boost_na_vaga()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t text; p integer; vaga text;
begin
  if new.boost_id like 'ativo-%' then return new; end if;
  select tipo, pct into t, p from public.loja_boosts where id = new.boost_id;
  if t is null then return new; end if;
  vaga := 'ativo-' || t || '-' || p;
  insert into public.loja_boosts (id, nome, tipo, pct, moeda, preco, horas, ordem, ativo)
    values (vaga, 'Boost +' || p || '% ' || case when t = 'exp' then 'EXP' else 'Cash' end, t, p, 'rubini_coins', 1, 1, 99, false)
    on conflict (id) do nothing;
  new.boost_id := vaga;
  return new;
end;
$$;
drop trigger if exists boost_na_vaga on public.boosts_ativos;
create trigger boost_na_vaga before insert on public.boosts_ativos
  for each row execute function public.boost_na_vaga();

-- 3) Junta as boosts que já estão ligadas (cada pessoa fica com no máximo uma por vaga)
insert into public.boosts_ativos (perfil_id, boost_id, minutos_restantes, atualizado_em)
  select ba.perfil_id, 'ativo-' || lb.tipo || '-' || lb.pct, sum(ba.minutos_restantes), now()
  from public.boosts_ativos ba join public.loja_boosts lb on lb.id = ba.boost_id
  where ba.boost_id not like 'ativo-%' and ba.minutos_restantes > 0
  group by ba.perfil_id, lb.tipo, lb.pct
  on conflict (perfil_id, boost_id) do update
    set minutos_restantes = public.boosts_ativos.minutos_restantes + excluded.minutos_restantes,
        atualizado_em = now();
delete from public.boosts_ativos where boost_id not like 'ativo-%';

-- 4) Conferência: deve aparecer "tudo certo"
select case when count(*) = 0 then 'tudo certo' else 'algo errado: rode de novo' end as resultado
  from public.boosts_ativos where boost_id not like 'ativo-%';
