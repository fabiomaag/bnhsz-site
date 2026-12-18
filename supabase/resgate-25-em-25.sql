-- =====================================================================
-- bnhsz.com.br: RESGATE DE RUBINI COINS SÓ DE 25 EM 25 (18/12/2026)
-- No jogo só dá pra mandar Rubini Coins de 25 em 25, então o pedido de
-- resgate só aceita 25, 50, 75, 100... (o resto continua igual: 2 horas
-- de live assistida, saldo, nome do personagem).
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
  -- só de 25 em 25 (25, 50, 75, 100...), porque no jogo só dá pra mandar assim
  if p_quantidade is null or p_quantidade < 25 or p_quantidade % 25 <> 0 then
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
