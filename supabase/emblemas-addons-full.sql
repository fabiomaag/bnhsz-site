-- =====================================================================
-- EMBLEMAS DOS OUTFITS FULL (15/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql e os SQL de outfit/addons.
--
-- 4 emblemas, cada um para quem tem o outfit com Addon 1 + Addon 2 aplicados na conta:
--   Alumni            = Mage Full (só a versão MALE, a do Ferumbras' Hat)
--   Assassino Sombrio = Assassin Full
--   Nobre Guerreiro   = Warrior Full
--   Cavalheiro        = Nobleman Full
-- Quem já tem recebe agora; quem completar depois recebe na hora em que aplicar o último addon
-- (pelo Inventário, baú, presente do admin...). Addon parado no Inventário não conta.
-- O emblema fica para sempre. O BNH (admin) já recebe todo emblema novo sozinho.
-- Leve para o banco: só confere quando muda um addon desses 4 outfits.
-- =====================================================================

-- 1) Os 4 emblemas
insert into public.emblemas (id, nome, descricao, numero, ordem) values
  ('full-mage',     'Alumni',            'Já pensou em ensinar a magia Armageddon? Emblema dado a quem tem o Mage Full.', 'Full', 102),
  ('full-assassin', 'Assassino Sombrio', 'A lâmina invisível é a mais mortal. Emblema dado a quem tem o Assassin Full.', 'Full', 103),
  ('full-warrior',  'Nobre Guerreiro',   'Eu luto por aqueles que não podem. Emblema dado a quem tem o Warrior Full.', 'Full', 104),
  ('full-nobleman', 'Cavalheiro',        'Toda a gente pode ser um herói de vez em quando, mas um cavalheiro é algo que se é sempre ou não se é. Emblema dado a quem tem o Nobleman Full.', 'Full', 105)
on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao,
                               numero = excluded.numero, ordem = excluded.ordem;

-- 2) Confere UMA linha de outfit da pessoa e dá o emblema se estiver full
create or replace function public.atualizar_emblema_full(p_perfil uuid, p_outfit text, p_addons integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  completo boolean;
begin
  if p_perfil is null or p_outfit not in ('mage', 'assassin', 'warrior', 'nobleman') then return; end if;
  if exists (select 1 from public.admins a where a.perfil_id = p_perfil) then return; end if;
  if p_outfit = 'mage' then
    completo := public.addons_do_sexo(p_addons, 'male') = 3;
  else
    completo := public.addons_do_sexo(p_addons, 'male') = 3 or public.addons_do_sexo(p_addons, 'female') = 3;
  end if;
  if not completo then return; end if;
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
    values (p_perfil, 'full-' || p_outfit, 'Completou o ' || initcap(p_outfit) || ' Full')
    on conflict (perfil_id, emblema) do nothing;
end;
$$;
revoke execute on function public.atualizar_emblema_full(uuid, text, integer) from public, anon, authenticated;

-- 3) Toda vez que um addon desses outfits é aplicado, confere o emblema
create or replace function public.gatilho_emblema_full()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.atualizar_emblema_full(new.perfil_id, new.outfit, new.addons);
  return null;
end;
$$;
revoke execute on function public.gatilho_emblema_full() from public, anon, authenticated;
drop trigger if exists conferir_emblema_full on public.perfil_outfits;
create trigger conferir_emblema_full after insert or update of addons on public.perfil_outfits
  for each row when (new.outfit in ('mage', 'assassin', 'warrior', 'nobleman'))
  execute function public.gatilho_emblema_full();

-- 4) Entrega agora para quem já tem
select public.atualizar_emblema_full(po.perfil_id, po.outfit, po.addons)
  from public.perfil_outfits po
 where po.outfit in ('mage', 'assassin', 'warrior', 'nobleman');

notify pgrst, 'reload schema';

-- Conferência: quantas pessoas têm cada emblema (a conta admin aparece em todos)
select e.nome as emblema, count(pe.perfil_id) as pessoas
  from public.emblemas e left join public.perfil_emblemas pe on pe.emblema = e.id
 where e.id like 'full-%' group by e.nome, e.ordem order by e.ordem;
