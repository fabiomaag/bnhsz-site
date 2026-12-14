-- =====================================================================
-- EQUIPAR SOZINHO OS 5 PRIMEIROS EMBLEMAS (14/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql e emblemas-equipados.sql.
--
-- Regra: os 5 PRIMEIROS emblemas que cada pessoa ganha já entram equipados no perfil público.
-- Do 6º em diante nada é equipado sozinho (a pessoa equipa na Minha conta, se quiser).
--  * Se a pessoa desequipar um desses 5, ele não volta sozinho.
--  * Emblemas que evoluem (Horas de live I..X, Level I..X) contam como UM só: quando sobem de nível,
--    continuam no mesmo lugar e não gastam outra das 5 vagas.
--  * Se os 5 lugares estiverem ocupados (a pessoa equipou outros na mão), o emblema novo não entra.
--  * Quem já tem emblemas hoje e ainda não equipou nenhum: os 5 primeiros que ganhou são equipados agora.
-- =====================================================================

-- Quais emblemas (famílias) já passaram pela regra dos 5 primeiros, por pessoa
create table if not exists public.perfil_emblemas_auto (
  perfil_id  uuid not null references public.perfis(id) on delete cascade,
  familia    text not null,
  primary key (perfil_id, familia)
);
alter table public.perfil_emblemas_auto enable row level security;
revoke all on public.perfil_emblemas_auto from anon, authenticated;

-- Equipa um emblema sozinho, se ele estiver entre os 5 primeiros da pessoa
create or replace function public.equipar_emblema_sozinho(p_perfil uuid, p_emblema text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  f text := public.emblema_familia(p_emblema);
  livre smallint;
begin
  if exists (select 1 from public.perfil_emblemas_auto where perfil_id = p_perfil and familia = f) then return; end if;
  if (select count(*) from public.perfil_emblemas_auto where perfil_id = p_perfil) >= 5 then return; end if;
  insert into public.perfil_emblemas_auto (perfil_id, familia) values (p_perfil, f) on conflict do nothing;
  if exists (select 1 from public.perfil_emblemas_equipados where perfil_id = p_perfil and emblema = f) then return; end if;
  select min(s) into livre from generate_series(1, 5) s
   where not exists (select 1 from public.perfil_emblemas_equipados q where q.perfil_id = p_perfil and q.posicao = s);
  if livre is null then return; end if;
  insert into public.perfil_emblemas_equipados (perfil_id, posicao, emblema) values (p_perfil, livre, f)
    on conflict do nothing;
end;
$$;
revoke execute on function public.equipar_emblema_sozinho(uuid, text) from public, anon, authenticated;

create or replace function public.gatilho_equipar_emblema_sozinho()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.equipar_emblema_sozinho(new.perfil_id, new.emblema);
  return new;
end;
$$;
revoke execute on function public.gatilho_equipar_emblema_sozinho() from public, anon, authenticated;

drop trigger if exists equipar_emblema_sozinho on public.perfil_emblemas;
create trigger equipar_emblema_sozinho after insert on public.perfil_emblemas
  for each row execute function public.gatilho_equipar_emblema_sozinho();

-- Quem já tem emblemas e ainda não equipou nenhum (e nunca passou por esta regra): equipa os 5 primeiros agora
do $$
declare
  r record;
begin
  for r in
    select pe.perfil_id, pe.emblema
      from public.perfil_emblemas pe join public.emblemas e on e.id = pe.emblema
     where not exists (select 1 from public.perfil_emblemas_equipados q where q.perfil_id = pe.perfil_id)
       and not exists (select 1 from public.perfil_emblemas_auto a where a.perfil_id = pe.perfil_id)
     order by pe.perfil_id, pe.recebido_em, e.ordem
  loop
    perform public.equipar_emblema_sozinho(r.perfil_id, r.emblema);
  end loop;
end;
$$;
