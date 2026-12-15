-- 15/12: farm em lote (site mais leve pro Supabase grátis)
-- O servidor do Assista e ganhe registrava o farm de cada pessoa num pedido separado ao banco, de 5 em 5 min
-- (100 pessoas no chat = 100 pedidos). Cada pedido vira uma linha nos logs do Supabase (Log Ingestion, 1 GB/mês no
-- plano grátis). Esta função recebe até 25 pessoas de uma vez e chama a mesma registrar_assistindo pra cada uma:
-- as regras do farm NÃO mudam. Se uma pessoa der erro, só ela fica de fora (as outras contam normalmente).
-- Enquanto este SQL não for rodado, o servidor continua no jeito antigo (1 pedido por pessoa), sem quebrar nada.
-- Pode rodar mais de uma vez.

create or replace function public.registrar_assistindo_lote(
  p_live_id text, p_live_inicio timestamptz, p_lista jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  x jsonb;
  r jsonb;
  saida jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(p_lista) is distinct from 'array' then return saida; end if;
  for x in select value from jsonb_array_elements(p_lista) limit 50 loop
    begin
      r := public.registrar_assistindo(
        (x->>'p')::uuid, p_live_id, p_live_inicio,
        coalesce((x->>'sub')::boolean, false), coalesce((x->>'falou')::boolean, false), coalesce((x->>'ext')::boolean, false)
      );
      saida := saida || jsonb_build_array(jsonb_build_object('p', x->>'p', 'ok', true, 'r', r));
    exception when others then
      saida := saida || jsonb_build_array(jsonb_build_object('p', x->>'p', 'ok', false, 'erro', sqlerrm));
    end;
  end loop;
  return saida;
end;
$$;

-- só o servidor (chave secreta) pode chamar, igual à registrar_assistindo
revoke execute on function public.registrar_assistindo_lote(text, timestamptz, jsonb) from public, anon, authenticated;
grant execute on function public.registrar_assistindo_lote(text, timestamptz, jsonb) to service_role;

-- avisa o site que a função nova existe
notify pgrst, 'reload schema';
