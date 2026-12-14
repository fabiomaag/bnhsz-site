-- 14/12/2026: o site para de mostrar a porcentagem de chance dos prêmios dos baús.
-- No lugar, cada prêmio ganha uma RARIDADE (Comum, Incomum, Raro, Épico, Lendário, Mítico), calculada pela chance:
--   Comum    = 15% ou mais
--   Incomum  = de 7% até 14,9%
--   Raro     = de 3% até 6,9%
--   Épico    = de 1,5% até 2,9%
--   Lendário = de 0,8% até 1,4%
--   Mítico   = abaixo de 0,8%
-- (a coluna chance está em DÉCIMOS de por cento: 150 = 15%, 8 = 0,8%)
--
-- O que este SQL faz, em todas as tabelas de prêmios de baú:
--   1) cria a coluna "raridade", que se calcula sozinha pela chance (mudou a chance, muda a raridade);
--   2) tira do site (anon/authenticated) a permissão de ler a coluna "chance": o navegador só vê a raridade.
-- O sorteio continua igual: as funções de abrir baú rodam no banco (security definer) e leem a chance normalmente.
--
-- Atenção: se algum SQL antigo for rodado de novo e tiver "grant select on public.<tabela> to anon, authenticated",
-- a chance volta a ficar legível. Nesse caso, rode este arquivo de novo depois.

do $$
declare
  t text;
  cols text;
begin
  foreach t in array array['bau_premios', 'bau_diario_premios', 'bau_periodo_premios', 'bau_raridade_premios', 'bau_divulgador_premios'] loop
    if to_regclass('public.' || t) is null then
      raise notice 'Tabela % não existe, pulei.', t;
      continue;
    end if;

    if not exists (select 1 from information_schema.columns
                   where table_schema = 'public' and table_name = t and column_name = 'raridade') then
      execute format($f$
        alter table public.%I add column raridade text generated always as (
          case when chance >= 150 then 'comum'
               when chance >= 70  then 'incomum'
               when chance >= 30  then 'raro'
               when chance >= 15  then 'epico'
               when chance >= 8   then 'lendario'
               else 'mitico' end
        ) stored$f$, t);
    end if;

    -- o site pode ler todas as colunas, menos a chance
    select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
      from information_schema.columns
     where table_schema = 'public' and table_name = t and column_name <> 'chance';

    execute format('revoke select on public.%I from anon, authenticated', t);
    execute format('grant select (%s) on public.%I to anon, authenticated', cols, t);
  end loop;
end $$;

-- Conferência: quantos prêmios ficaram em cada raridade (só aparece pra você, no Supabase)
select 'Baús da Loja' as baus, raridade, count(*) from public.bau_premios group by 2
union all select 'Diário', raridade, count(*) from public.bau_diario_premios group by 2
union all select 'Semanal/Mensal', raridade, count(*) from public.bau_periodo_premios group by 2
union all select 'Baús de Raridade', raridade, count(*) from public.bau_raridade_premios group by 2
union all select 'Divulgador', raridade, count(*) from public.bau_divulgador_premios group by 2
order by 1, 2;
