-- =====================================================================
-- EMBLEMAS DE HORAS DE LIVE (08/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql.
--
-- 10 níveis (relógio de bronze, prata, ouro, platina e diamante; faixa preta com I a X):
--   I 10h · II 30h · III 50h · IV 100h · V 200h · VI 500h · VII 1.000h · VIII 2.000h · IX 5.000h · X 10.000h
-- É uma evolução: cada pessoa tem só UM emblema de horas, o do nível mais alto que alcançou.
-- Quando ela passa de nível, o emblema anterior some e o novo aparece (com a data em que subiu).
-- Confere sozinho toda vez que o tempo assistido da pessoa muda. O BNH (admin) fica fora, igual aos Rankings.
-- =====================================================================

insert into public.emblemas (id, nome, descricao, numero, ordem) values
  ('horas-1',  'Horas de live I',    'Assisti 10 horas de live do BNH.',     'I',    11),
  ('horas-2',  'Horas de live II',   'Assisti 30 horas de live do BNH.',     'II',   12),
  ('horas-3',  'Horas de live III',  'Assisti 50 horas de live do BNH.',     'III',  13),
  ('horas-4',  'Horas de live IV',   'Assisti 100 horas de live do BNH.',    'IV',   14),
  ('horas-5',  'Horas de live V',    'Assisti 200 horas de live do BNH.',    'V',    15),
  ('horas-6',  'Horas de live VI',   'Assisti 500 horas de live do BNH.',    'VI',   16),
  ('horas-7',  'Horas de live VII',  'Assisti 1.000 horas de live do BNH.',  'VII',  17),
  ('horas-8',  'Horas de live VIII', 'Assisti 2.000 horas de live do BNH.',  'VIII', 18),
  ('horas-9',  'Horas de live IX',   'Assisti 5.000 horas de live do BNH.',  'IX',   19),
  ('horas-10', 'Horas de live X',    'Assisti 10.000 horas de live do BNH.', 'X',    20)
on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao,
                               numero = excluded.numero, ordem = excluded.ordem;

-- Confere o nível de UMA pessoa e troca o emblema se ela subiu
create or replace function public.atualizar_emblema_horas(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  horas numeric;
  nivel integer;
  atual text;
begin
  if p_id is null or exists (select 1 from public.admins a where a.perfil_id = p_id) then return; end if;
  select coalesce(sum(minutos), 0) / 60.0 into horas from public.assistido where perfil_id = p_id;
  nivel := case when horas >= 10000 then 10 when horas >= 5000 then 9 when horas >= 2000 then 8
                when horas >= 1000 then 7 when horas >= 500 then 6 when horas >= 200 then 5
                when horas >= 100 then 4 when horas >= 50 then 3 when horas >= 30 then 2
                when horas >= 10 then 1 else 0 end;
  if nivel = 0 then return; end if;
  select emblema into atual from public.perfil_emblemas
   where perfil_id = p_id and emblema like 'horas-%'
   order by (substring(emblema from 7))::int desc limit 1;
  if atual is not null and (substring(atual from 7))::int >= nivel then return; end if;  -- nunca desce de nível
  delete from public.perfil_emblemas where perfil_id = p_id and emblema like 'horas-%';
  insert into public.perfil_emblemas (perfil_id, emblema, motivo)
  values (p_id, 'horas-' || nivel, 'Chegou a ' || floor(horas) || 'h de live');
end;
$$;
revoke execute on function public.atualizar_emblema_horas(uuid) from public, anon, authenticated;

create or replace function public.gatilho_emblema_horas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.minutos is distinct from old.minutos then
    perform public.atualizar_emblema_horas(new.perfil_id);
  end if;
  return null;
end;
$$;
revoke execute on function public.gatilho_emblema_horas() from public, anon, authenticated;
drop trigger if exists conferir_emblema_horas on public.assistido;
create trigger conferir_emblema_horas after insert or update of minutos on public.assistido
  for each row execute function public.gatilho_emblema_horas();

-- Entrega agora para quem já chegou (10h, 30h ou mais)
select public.atualizar_emblema_horas(x.perfil_id)
  from (select distinct perfil_id from public.assistido) x;

notify pgrst, 'reload schema';

-- Conferência: quantas pessoas estão em cada nível
select e.numero as nivel, e.descricao, count(pe.perfil_id) as pessoas
  from public.emblemas e left join public.perfil_emblemas pe on pe.emblema = e.id
 where e.id like 'horas-%' group by e.numero, e.descricao, e.ordem order by e.ordem;
