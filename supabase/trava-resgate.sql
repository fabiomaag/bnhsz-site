-- =====================================================================
-- bnhsz.com.br: TRAVA NO RESGATE DE RUBINI COINS (revisão de 01/12/2026)
-- Só deixa pedir resgate quem já assistiu pelo menos 2 HORAS de live no total
-- (somando todas as lives). Isso impede que alguém crie várias contas da
-- Twitch só pra pegar os presentes diários e sacar os Rubini Coins.
-- Pra mudar o tempo, troque o 120 (minutos) logo abaixo e rode de novo.
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================
create or replace function public.pedir_resgate(p_personagem text, p_quantidade integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := (select auth.uid());
  v_nome text := btrim(regexp_replace(coalesce(p_personagem, ''), '\s+', ' ', 'g'));
  v_saldo integer;
  v_login text;
  v_apelido text;
  v_minutos bigint;
  v_minimo integer := 120;  -- minutos de live assistida pra liberar o resgate
begin
  if v_id is null then raise exception 'Entre com a Twitch primeiro'; end if;
  if v_nome !~ '^[A-Za-z][A-Za-z '' -]{1,29}$' then
    raise exception 'Nome de personagem inválido';
  end if;
  if p_quantidade is null or p_quantidade < 1 then
    raise exception 'Quantidade inválida';
  end if;

  select coalesce(sum(minutos), 0) into v_minutos from public.assistido where perfil_id = v_id;
  if v_minutos < v_minimo then
    raise exception 'Para resgatar, assista pelo menos % horas de live com a extensão (você tem % min)',
      v_minimo / 60, v_minutos;
  end if;

  select rubini_coins, twitch_login, nome into v_saldo, v_login, v_apelido
    from public.perfis where id = v_id for update;
  if v_saldo is null then raise exception 'Conta não encontrada'; end if;
  if p_quantidade > v_saldo then raise exception 'Saldo insuficiente'; end if;

  update public.perfis set rubini_coins = rubini_coins - p_quantidade where id = v_id;
  insert into public.extrato (perfil_id, moeda, quantidade, motivo)
    values (v_id, 'rubini_coins', -p_quantidade, 'Resgate para ' || v_nome);
  insert into public.resgates (perfil_id, twitch_login, nome, personagem, quantidade)
    values (v_id, v_login, v_apelido, v_nome, p_quantidade);

  return v_saldo - p_quantidade;
end;
$$;
revoke execute on function public.pedir_resgate(text, integer) from public, anon;
grant execute on function public.pedir_resgate(text, integer) to authenticated;
notify pgrst, 'reload schema';

-- Conferência da season de dezembro: tem que aparecer
--   dia 5 = boost-exp-50, dia 7 = bau-prata, dia 28 = bau-twitch, dia 31 = chave-twitch
select dia, moeda, quantidade from public.season_premios
 where season_id = '2026-12' and dia in (5, 7, 28, 31) order by dia;
