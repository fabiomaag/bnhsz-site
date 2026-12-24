-- =====================================================================
-- EMBLEMAS "COLECIONADOR DE OUTFITS" (24/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql e bonus-auras-outfits.sql.
-- (Não depende do rankings-baus-mensagens-outfits.sql, mas usa a MESMA conta do ranking Outfits completas.)
--
-- 10 níveis, contando os outfits completos da pessoa:
--   I 1 · II 3 · III 5 · IV 7 · V 10 · VI 15 · VII 20 · VIII 30 · IX 50 · X 100
-- Outfit completo = Addon 1 + Addon 2 aplicados na conta (male ou female; cada outfit conta 1).
-- Os Retro, que não têm addon, contam só de ter. Item parado no Inventário não conta.
-- Quem já tem recebe agora; daqui pra frente a pessoa recebe na hora em que completa o outfit.
-- Os emblemas ficam para SEMPRE: quem chega no nível II continua com o I, e assim por diante.
-- O BNH (admin) fica fora da contagem (a conta admin já recebe todos os emblemas sozinha).
-- =====================================================================

-- 1) Os 10 emblemas
insert into public.emblemas (id, nome, descricao, numero, ordem) values
  ('outfits-1', 'Colecionador de outfits I', 'Completei 1 outfit no site.', 'I', 109),
  ('outfits-2', 'Colecionador de outfits II', 'Completei 3 outfits no site.', 'II', 110),
  ('outfits-3', 'Colecionador de outfits III', 'Completei 5 outfits no site.', 'III', 111),
  ('outfits-4', 'Colecionador de outfits IV', 'Completei 7 outfits no site.', 'IV', 112),
  ('outfits-5', 'Colecionador de outfits V', 'Completei 10 outfits no site.', 'V', 113),
  ('outfits-6', 'Colecionador de outfits VI', 'Completei 15 outfits no site.', 'VI', 114),
  ('outfits-7', 'Colecionador de outfits VII', 'Completei 20 outfits no site.', 'VII', 115),
  ('outfits-8', 'Colecionador de outfits VIII', 'Completei 30 outfits no site.', 'VIII', 116),
  ('outfits-9', 'Colecionador de outfits IX', 'Completei 50 outfits no site.', 'IX', 117),
  ('outfits-10', 'Colecionador de outfits X', 'Completei 100 outfits no site.', 'X', 118)
on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao,
                               numero = excluded.numero, ordem = excluded.ordem;

-- 2) Conta os outfits completos de UMA pessoa e dá os níveis que faltam
create or replace function public.atualizar_emblema_outfits(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  n bigint;
begin
  if p_id is null or exists (select 1 from public.admins a where a.perfil_id = p_id) then return; end if;
  select count(*) into n
    from public.perfil_outfits po
   where po.perfil_id = p_id
     and (public.addons_do_sexo(po.addons, 'male') = 3
          or public.addons_do_sexo(po.addons, 'female') = 3
          or (po.tem_outfit and exists (select 1 from public.outfit_bonus b where b.outfit = po.outfit and b.so_outfit)));
  if n < 1 then return; end if;
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  select p_id, 'outfits-' || l.nivel, 'Completou ' || l.outfits || case when l.outfits = 1 then ' outfit' else ' outfits' end || ' no site'
    from (values (1, 1), (2, 3), (3, 5), (4, 7), (5, 10), (6, 15), (7, 20), (8, 30), (9, 50), (10, 100)) as l(nivel, outfits)
   where l.outfits <= n
   order by l.nivel
  on conflict (perfil_id, emblema) do nothing;
end;
$$;
revoke execute on function public.atualizar_emblema_outfits(uuid) from public, anon, authenticated;

-- 3) Toda vez que a pessoa ganha um outfit ou aplica um addon, confere o emblema dela
create or replace function public.gatilho_emblema_outfits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.atualizar_emblema_outfits(new.perfil_id);
  return null;
end;
$$;
revoke execute on function public.gatilho_emblema_outfits() from public, anon, authenticated;
drop trigger if exists conferir_emblema_outfits on public.perfil_outfits;
create trigger conferir_emblema_outfits after insert or update of addons, tem_outfit on public.perfil_outfits
  for each row execute function public.gatilho_emblema_outfits();

-- 4) Entrega agora para quem já tem outfits completos
select public.atualizar_emblema_outfits(d.perfil_id)
  from (select distinct perfil_id from public.perfil_outfits) d;

notify pgrst, 'reload schema';

-- Conferência: quantas pessoas estão em cada nível (a conta admin aparece em todos)
select e.numero as nivel, e.descricao, count(pe.perfil_id) as pessoas
  from public.emblemas e left join public.perfil_emblemas pe on pe.emblema = e.id
 where e.id like 'outfits-%' group by e.numero, e.descricao, e.ordem order by e.ordem;
