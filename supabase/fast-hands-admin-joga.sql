-- =====================================================================
-- Fast Hands: a conta admin (BNH) joga como pessoa comum (15/12).
-- Rodar UMA vez no Supabase. Pode rodar de novo sem problema.
--  * Tira da conta admin os 20 emblemas do Fast Hands que ela recebia de graça
--    (também dos 5 equipados no perfil).
--  * A conta admin passa a ganhar esses emblemas jogando, igual a todo mundo.
--  * Emblema novo do Fast Hands NÃO vai mais sozinho para o admin.
--  * No fim, já confere o que o admin jogou depois do reset e entrega o que ele ganhou.
-- (O ranking do Fast Hands já contava o admin.)
-- =====================================================================
begin;

-- 1) O admin não recebe mais os emblemas do Fast Hands de graça
create or replace function public.dar_emblemas_ao_admin(p_admin uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  select p_admin, e.id, 'Conta admin'
    from public.emblemas e
   where e.id not like 'fh-%'   -- Fast Hands o admin ganha jogando
   order by e.ordem, e.id
  on conflict (perfil_id, emblema) do nothing;
end;
$$;
revoke execute on function public.dar_emblemas_ao_admin(uuid) from public, anon, authenticated;

create or replace function public.gatilho_emblema_novo_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  select a.perfil_id, new.id, 'Conta admin' from public.admins a
   where new.id not like 'fh-%'   -- Fast Hands o admin ganha jogando
  on conflict (perfil_id, emblema) do nothing;
  return null;
end;
$$;
revoke execute on function public.gatilho_emblema_novo_admin() from public, anon, authenticated;

-- 2) Emblemas do Fast Hands passam a valer para o admin também
create or replace function public.atualizar_emblemas_fh(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec integer; jogos bigint;
begin
  -- 15/12: a conta admin joga como todo mundo (ganha os emblemas do Fast Hands jogando)
  if p_id is null then return; end if;
  select coalesce(max(pontos_sem_erro), 0), count(*) filter (where pontos > 0)
    into rec, jogos from public.fh_partidas where perfil_id = p_id;
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  select p_id, 'fh-pontos-' || l.nivel, 'Fez ' || l.alvo || ' pontos no Fast Hands'
    from (values (1,20),(2,60),(3,100),(4,200),(5,400),(6,600),(7,1000),(8,1500),(9,2000),(10,3000)) as l(nivel, alvo)
   where l.alvo <= rec order by l.nivel
  on conflict (perfil_id, emblema) do nothing;
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  select p_id, 'fh-jogos-' || l.nivel, 'Jogou Fast Hands ' || l.alvo || (case when l.alvo = 1 then ' vez' else ' vezes' end)
    from (values (1,1),(2,5),(3,10),(4,25),(5,50),(6,75),(7,100),(8,150),(9,200),(10,500)) as l(nivel, alvo)
   where l.alvo <= jogos order by l.nivel
  on conflict (perfil_id, emblema) do nothing;
end;
$$;
revoke execute on function public.atualizar_emblemas_fh(uuid) from public, anon, authenticated;

-- 3) Tira os emblemas do Fast Hands do admin
delete from public.perfil_emblemas_equipados e
 where e.emblema like 'fh-%' and exists (select 1 from public.admins a where a.perfil_id = e.perfil_id);
delete from public.perfil_emblemas e
 where e.emblema like 'fh-%' and exists (select 1 from public.admins a where a.perfil_id = e.perfil_id);

-- 4) Entrega o que o admin já ganhou jogando depois do reset
select public.atualizar_emblemas_fh(a.perfil_id) from public.admins a;

commit;

-- Conferência: emblemas do Fast Hands que a conta admin tem agora (só os ganhos jogando)
select pe.emblema from public.perfil_emblemas pe
 where pe.emblema like 'fh-%' and exists (select 1 from public.admins a where a.perfil_id = pe.perfil_id)
 order by pe.emblema;
