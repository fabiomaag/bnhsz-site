-- =====================================================================
-- BAÚ DE OBSIDIANA (24/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema: não duplica nada e não mexe em saldo, inventário nem histórico de ninguém.
-- Precisa ter rodado antes: auras-baus-loja.sql, bonus-auras-outfits.sql, raridade-premios.sql,
-- boosts-juntar-tempo.sql, admin-painel.sql e mercado-ofertas.sql.
--
--  * Baú novo na Loja, depois do Diamante: baú 2.000.000 Cash + chave 1.280.000 Cash
--    (1,78x o Diamante; a chave dobra a cada baú, como nos outros).
--  * Prêmios = os do Diamante com o mesmo aumento (cerca de 1,8x), com as mesmas chances:
--      930.000 Cash 43% · 1.750.000 Cash 25% · 900 Points 15% · 4.640.000 Cash 10% · 90 Rubini Coins 0,5%
--      Addon 1 e 2 do Brotherhood e Addon 1 e 2 do Nightmare: 1% cada
--      Boost +150% EXP (3 horas) e Boost +150% Cash (3 horas): 1% cada · Aura de Obsidiana: 0,5%
--  * Brotherhood completo e Nightmare completo: +2,5% Cash e +2,5% EXP cada um.
--  * Aura de Obsidiana aplicada na conta: +2,5% Cash e +2,5% EXP.
-- =====================================================================

-- 1) Outfits e bônus de cada um completo (Addon 1 + Addon 2)
insert into public.outfits (id, nome, grupo, ordem) values
  ('brotherhood', 'Brotherhood', 'conquista', 61),
  ('nightmare',   'Nightmare',   'conquista', 62)
on conflict (id) do update set nome = excluded.nome, grupo = excluded.grupo, ordem = excluded.ordem;

insert into public.outfit_bonus (outfit, sexo, cash_pct, exp_pct, ordem) values
  ('brotherhood', null, 2.5, 2.5, 18),
  ('nightmare',   null, 2.5, 2.5, 19)
on conflict (outfit, (coalesce(sexo, ''))) do update set cash_pct = excluded.cash_pct, exp_pct = excluded.exp_pct, ordem = excluded.ordem;

-- 2) Aura
insert into public.auras (id, nome, ordem, cash_pct, exp_pct) values ('obsidiana', 'Aura de Obsidiana', 29, 2.5, 2.5)
on conflict (id) do update set nome = excluded.nome, ordem = excluded.ordem, cash_pct = excluded.cash_pct, exp_pct = excluded.exp_pct;

-- 3) Boosts de +150% por 3 horas (não ficam à venda, só saem neste baú)
insert into public.loja_boosts (id, nome, tipo, pct, moeda, preco, horas, ordem, ativo) values
  ('exp-150-3h',     '+150% EXP (3 horas)',  'exp',  150, 'rubini_coins', 1, 3, 88, false),
  ('cash-150-3h',    '+150% Cash (3 horas)', 'cash', 150, 'rubini_coins', 1, 3, 89, false),
  ('ativo-exp-150',  'Boost +150% EXP',      'exp',  150, 'rubini_coins', 1, 1, 99, false),
  ('ativo-cash-150', 'Boost +150% Cash',     'cash', 150, 'rubini_coins', 1, 1, 99, false)
on conflict (id) do update set nome = excluded.nome, tipo = excluded.tipo, pct = excluded.pct, horas = excluded.horas, ordem = excluded.ordem, ativo = false;

-- 4) O baú e os prêmios (chance em décimos de por cento: 10 = 1%; soma 1000)
insert into public.loja_baus (id, nome, ordem, preco_bau, preco_chave, moeda_chave, devolve_repetido, ativo) values
  ('obsidiana', 'Baú de Obsidiana', 9, 2000000, 1280000, 'gold_coins', 3280000, true)
on conflict (id) do update set
  nome = excluded.nome, ordem = excluded.ordem, preco_bau = excluded.preco_bau, preco_chave = excluded.preco_chave,
  moeda_chave = excluded.moeda_chave, devolve_repetido = excluded.devolve_repetido, ativo = excluded.ativo;

delete from public.bau_premios where bau_id = 'obsidiana';
insert into public.bau_premios (bau_id, ordem, tipo, quantidade, outfit, addon, item, item_nome, chance) values
  ('obsidiana',  1, 'gold_coins',    930000, null, null, null, null, 430),
  ('obsidiana',  2, 'gold_coins',   1750000, null, null, null, null, 250),
  ('obsidiana',  3, 'points',           900, null, null, null, null, 150),
  ('obsidiana',  4, 'gold_coins',   4640000, null, null, null, null, 100),
  ('obsidiana',  5, 'rubini_coins',      90, null, null, null, null,   5),
  ('obsidiana',  6, 'addon', 0, 'brotherhood', 1, null, null, 10),
  ('obsidiana',  7, 'addon', 0, 'brotherhood', 2, null, null, 10),
  ('obsidiana',  8, 'addon', 0, 'nightmare',   1, null, null, 10),
  ('obsidiana',  9, 'addon', 0, 'nightmare',   2, null, null, 10),
  ('obsidiana', 20, 'item',  1, null, null, 'aura-obsidiana',    'Aura de Obsidiana',          5),
  ('obsidiana', 21, 'item',  1, null, null, 'boost-exp-150-3h',  'Boost +150% EXP (3 horas)', 10),
  ('obsidiana', 22, 'item',  1, null, null, 'boost-cash-150-3h', 'Boost +150% Cash (3 horas)', 10);

-- 5) Ativar a boost de +150% pelo Inventário (o resto igual)
create or replace function public.ativar_boost_item(p_item text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := (select auth.uid());
  b public.loja_boosts;
  tem integer;
  resta integer;
  v_id text;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a Twitch primeiro.'); end if;
  if p_item = 'boost-exp' then v_id := 'drop-exp-100';
  elsif p_item ~ '^boost-(exp|cash)-(50|100|150)-[13]h$' then v_id := substr(p_item, 7);
  else return jsonb_build_object('ok', false, 'erro', 'Esse item não é uma boost.'); end if;
  select * into b from public.loja_boosts where id = v_id;
  if b.id is null then return jsonb_build_object('ok', false, 'erro', 'A boost ainda está sendo preparada. Tente mais tarde.'); end if;

  update public.inventario set quantidade = quantidade - 1, atualizado_em = now()
    where perfil_id = eu and item = p_item and quantidade > 0
    returning quantidade into tem;
  if tem is null then return jsonb_build_object('ok', false, 'erro', 'Você não tem essa boost.'); end if;
  delete from public.inventario where perfil_id = eu and item = p_item and quantidade = 0;

  -- o gatilho boost_na_vaga (boosts-juntar-tempo.sql) põe na vaga certa e soma o tempo
  insert into public.boosts_ativos (perfil_id, boost_id, minutos_restantes, atualizado_em)
    values (eu, b.id, b.horas * 60, now())
    on conflict (perfil_id, boost_id) do update
      set minutos_restantes = public.boosts_ativos.minutos_restantes + excluded.minutos_restantes,
          atualizado_em = now();
  select minutos_restantes into resta from public.boosts_ativos
    where perfil_id = eu and boost_id = 'ativo-' || b.tipo || '-' || b.pct;

  return jsonb_build_object('ok', true, 'item_tem', tem, 'minutos_restantes', coalesce(resta, b.horas * 60),
                            'pct', b.pct, 'tipo', b.tipo, 'horas', b.horas);
end;
$$;
revoke execute on function public.ativar_boost_item(text) from public, anon;
grant execute on function public.ativar_boost_item(text) to authenticated;

-- 6) Painel Admin: poder enviar a boost de +150% (o resto igual)
create or replace function public.admin_item_valido(p_item text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare m text[];
begin
  if p_item is null then return false; end if;
  -- baús e chaves: os especiais + os da Loja
  m := regexp_match(p_item, '^(bau|chave)-([a-z0-9-]+)$');
  if m is not null then
    return m[2] in ('diario','divulgador','comum','incomum','raro','epico','lendario','mitico','haha','twitch')
        or exists (select 1 from public.loja_baus where id = m[2]);
  end if;
  -- outfit e addons
  m := regexp_match(p_item, '^outfit-([a-z0-9-]+)$');
  if m is not null then return exists (select 1 from public.outfits where id = m[1]); end if;
  m := regexp_match(p_item, '^addon-[12]-([a-z0-9-]+?)(-male|-female)?$');
  if m is not null then return exists (select 1 from public.outfits where id = m[1]); end if;
  m := regexp_match(p_item, '^full-([a-z0-9-]+)$');
  if m is not null then return exists (select 1 from public.outfits where id = m[1]); end if;
  if p_item = 'pacote-ferumbras-hat' then return true; end if;
  -- auras
  m := regexp_match(p_item, '^aura-([a-z0-9-]+)$');
  if m is not null then return exists (select 1 from public.auras where id = m[1]); end if;
  -- boosts
  return p_item ~ '^boost-exp$' or p_item ~ '^boost-(exp|cash)-(50|100|150)-(1|3)h$';
end;
$$;
revoke execute on function public.admin_item_valido(text) from public, anon, authenticated;

-- 7) Mercado: poder ofertar o baú, a chave, a aura e as boosts novas (o resto igual)
create or replace function public.mk_item_existe(p_item text)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.mk_item_ok(p_item) and (
    p_item ~ '^(bau|chave)-(comum|incomum|raro|epico|lendario|mitico|divulgador|madeira|pedra|bronze|ferro|prata|ouro|platina|diamante|obsidiana)$'
    or p_item ~ '^boost-(exp|(exp|cash)-(50|100|150)-(1|3)h)$'
    or p_item ~ '^aura-(fogo|energia|gelo|veneno|comum|incomum|raro|epico|lendario|mitico|madeira|pedra|bronze|ferro|prata|ouro|platina|diamante|obsidiana)$'
    or exists (select 1 from public.inventario where item = p_item)
    or exists (select 1 from public.mercado_anuncios where item = p_item));
$$;
revoke execute on function public.mk_item_existe(text) from public, anon, authenticated;

notify pgrst, 'reload schema';

-- CONFERÊNCIA: tem que aparecer: Baú de Obsidiana, 100.0, 12
select b.nome as bau, sum(p.chance) / 10.0 as chance_total_pct, count(*) as premios
from public.loja_baus b join public.bau_premios p on p.bau_id = b.id
where b.id = 'obsidiana' group by b.nome;
