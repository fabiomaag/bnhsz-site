-- =====================================================================
-- GAMES > FAST HANDS (14/12/2026)
-- Rode este arquivo UMA vez no Supabase (SQL Editor > New query > colar > Run).
-- Pode rodar de novo sem problema. Precisa ter rodado antes: emblemas.sql,
-- emblemas-equipados.sql, emblemas-equipar-sozinho.sql e emblemas-admin.sql.
--
-- Como funciona:
--  * Regras: grade 4x4 com 3 quadrados roxos. Começa com 10 segundos; a cada 40 pontos ganha
--    +10 segundos. Clicar fora de um roxo (quadrado escuro ou divisória) ou deixar o tempo acabar = perdeu.
--  * Continuar: ao perder, pode pagar Points para seguir (1ª vez 100, 2ª 250, 3ª 500). Depois
--    da 3ª não tem mais. Continuar dá +10 segundos no tempo que sobrava (se o tempo acabou,
--    volta com 10 segundos).
--  * Quem está logado começa a partida pelo site (fh_iniciar): o banco anota a hora e sorteia
--    o "embaralhamento" dos quadrados daquela partida.
--  * No fim, o site manda os cliques (em que quadrado e em que milésimo de segundo do jogo).
--    O banco REFAZ a partida inteira com o mesmo embaralhamento e conta ele mesmo os pontos.
--    O número que o navegador diz NÃO vale nada; vale o que o banco contou. Os "continuar"
--    só valem se foram pagos no banco (fh_continuar).
--  * A partida não pode ter durado mais do que o tempo real desde que começou, e não aceita
--    dois cliques em menos de 25 milésimos.
--  * Em cada centena de pontos: chuva de roxos (todos os 16 ficam roxos), 1 quadrado dourado
--    (+2 s e +100 Cash) e 1 bomba (-2 s e -100 Cash; não é erro, mas se zerar o tempo, perdeu).
--  * Prêmio: 5 Cash por ponto (contando os pontos depois de continuar) + dourados - bombas, no máximo 1.000.000 de
--    Cash por dia (dia de Brasília). Cada partida vira uma linha no Extrato.
--  * Emblemas de pontos (20..3000) contam só os pontos feitos ANTES do primeiro erro (sem errar
--    e sem o tempo acabar). Emblemas de partidas (1..500; partida com pelo menos 1 ponto).
--    Cumulativos: quem chega no II continua com o I.
--  * Sem login dá pra jogar, mas não ganha nada e não tem "continuar".
-- =====================================================================

-- 1) Partidas
create table if not exists public.fh_partidas (
  id          bigint generated always as identity primary key,
  perfil_id   uuid not null references public.perfis(id) on delete cascade,
  semente     integer not null,
  iniciada_em timestamptz not null default now(),
  terminada_em timestamptz,
  pontos      integer,
  duracao_ms  integer,
  cash        integer
);
alter table public.fh_partidas add column if not exists continuacoes integer not null default 0;
alter table public.fh_partidas add column if not exists pontos_sem_erro integer;
create index if not exists fh_partidas_perfil on public.fh_partidas (perfil_id, iniciada_em desc);
create index if not exists fh_partidas_pontos on public.fh_partidas (pontos desc) where pontos is not null;
alter table public.fh_partidas enable row level security;
revoke all on public.fh_partidas from anon, authenticated;

-- 2) Os 20 emblemas
insert into public.emblemas (id, nome, descricao, numero, ordem) values
  ('fh-pontos-1',  'Fast Hands I',    'Fiz 20 pontos numa partida do Fast Hands sem errar.',    'I',    72),
  ('fh-pontos-2',  'Fast Hands II',   'Fiz 60 pontos numa partida do Fast Hands sem errar.',    'II',   73),
  ('fh-pontos-3',  'Fast Hands III',  'Fiz 100 pontos numa partida do Fast Hands sem errar.',   'III',  74),
  ('fh-pontos-4',  'Fast Hands IV',   'Fiz 200 pontos numa partida do Fast Hands sem errar.',   'IV',   75),
  ('fh-pontos-5',  'Fast Hands V',    'Fiz 400 pontos numa partida do Fast Hands sem errar.',   'V',    76),
  ('fh-pontos-6',  'Fast Hands VI',   'Fiz 600 pontos numa partida do Fast Hands sem errar.',   'VI',   77),
  ('fh-pontos-7',  'Fast Hands VII',  'Fiz 1.000 pontos numa partida do Fast Hands sem errar.', 'VII',  78),
  ('fh-pontos-8',  'Fast Hands VIII', 'Fiz 1.500 pontos numa partida do Fast Hands sem errar.', 'VIII', 79),
  ('fh-pontos-9',  'Fast Hands IX',   'Fiz 2.000 pontos numa partida do Fast Hands sem errar.', 'IX',   80),
  ('fh-pontos-10', 'Fast Hands X',    'Fiz 3.000 pontos numa partida do Fast Hands sem errar.', 'X',    81),
  ('fh-jogos-1',   'Viciado no Fast Hands I',    'Joguei Fast Hands pela primeira vez.', 'I',    82),
  ('fh-jogos-2',   'Viciado no Fast Hands II',   'Joguei Fast Hands 5 vezes.',           'II',   83),
  ('fh-jogos-3',   'Viciado no Fast Hands III',  'Joguei Fast Hands 10 vezes.',          'III',  84),
  ('fh-jogos-4',   'Viciado no Fast Hands IV',   'Joguei Fast Hands 25 vezes.',          'IV',   85),
  ('fh-jogos-5',   'Viciado no Fast Hands V',    'Joguei Fast Hands 50 vezes.',          'V',    86),
  ('fh-jogos-6',   'Viciado no Fast Hands VI',   'Joguei Fast Hands 75 vezes.',          'VI',   87),
  ('fh-jogos-7',   'Viciado no Fast Hands VII',  'Joguei Fast Hands 100 vezes.',         'VII',  88),
  ('fh-jogos-8',   'Viciado no Fast Hands VIII', 'Joguei Fast Hands 150 vezes.',         'VIII', 89),
  ('fh-jogos-9',   'Viciado no Fast Hands IX',   'Joguei Fast Hands 200 vezes.',         'IX',   90),
  ('fh-jogos-10',  'Viciado no Fast Hands X',    'Joguei Fast Hands 500 vezes.',         'X',    91)
on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao,
                               numero = excluded.numero, ordem = excluded.ordem;

-- 3) Começar uma partida (abandona a que estiver aberta)
create or replace function public.fh_iniciar()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  ultima timestamptz;
  s integer;
  novo bigint;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a Twitch para ganhar prêmios.'); end if;
  select max(iniciada_em) into ultima from public.fh_partidas where perfil_id = eu;
  if ultima is not null and ultima > now() - interval '2 seconds' then
    return jsonb_build_object('ok', false, 'erro', 'Calma! Espere 2 segundinhos para começar outra.');
  end if;
  -- partida aberta que não foi terminada fica sem pontos (abandonada)
  update public.fh_partidas set terminada_em = now(), pontos = 0, pontos_sem_erro = 0, cash = 0
   where perfil_id = eu and terminada_em is null;
  s := 1 + floor(random() * 2147483645)::integer;
  insert into public.fh_partidas (perfil_id, semente) values (eu, s) returning id into novo;
  return jsonb_build_object('ok', true, 'id', novo, 'semente', s);
end;
$$;
revoke execute on function public.fh_iniciar() from public, anon;
grant execute on function public.fh_iniciar() to authenticated;

-- 4) Refaz a partida a partir dos cliques. Devolve {pontos, pontos antes do 1º erro, bônus de Cash}.
--    Regras IGUAIS às do jogo no site (js/principal/18c-fast-hands.js, entre MOTOR-INICIO e MOTOR-FIM):
--    mudou lá, mude aqui. Em cada centena de pontos: chuva de roxos (ponto 60..99), 1 quadrado dourado
--    (+2 s, +100 Cash; ponto 10..54) e 1 bomba (-2 s, -100 Cash; ponto 10..54, some depois de 15 pontos).
create or replace function public.fh_h(p_sem integer, p_b integer, p_k integer)
returns bigint language sql immutable set search_path = '' as $$
  select ((((((p_sem::bigint % 1000003) * 7 + p_b * 7919 + p_k * 104729 + 1) % 2147483647) * 48271) % 2147483647) * 48271) % 2147483647;
$$;
create or replace function public.fh_lim(p_sem integer, p_b integer, p_tipo text)
returns integer language sql immutable set search_path = '' as $$
  select case p_tipo
    when 'f' then 100 * p_b + 60 + (public.fh_h(p_sem, p_b, 1) % 40)::integer
    when 'o' then 100 * p_b + 10 + (public.fh_h(p_sem, p_b, 2) % 45)::integer
    else (select case when x = 100 * p_b + 10 + (public.fh_h(p_sem, p_b, 2) % 45)::integer then x + 5 else x end
            from (select 100 * p_b + 10 + (public.fh_h(p_sem, p_b, 3) % 45)::integer as x) q)
  end;
$$;
create or replace function public.fh_livres(p_ativos integer[], p_c integer, p_bomba integer)
returns integer[] language sql immutable set search_path = '' as $$
  select array(select g from generate_series(0, 15) g
                where g <> all(coalesce(p_ativos, '{}')) and g <> p_c and g <> p_bomba order by g);
$$;
revoke execute on function public.fh_h(integer, integer, integer) from public, anon, authenticated;
revoke execute on function public.fh_lim(integer, integer, text) from public, anon, authenticated;
revoke execute on function public.fh_livres(integer[], integer, integer) from public, anon, authenticated;

drop function if exists public.fh_contar(integer, integer[], integer[]);
create or replace function public.fh_contar(p_semente integer, p_tempos integer[], p_casas integer[], p_continuar integer)
returns integer[]
language plpgsql
immutable
set search_path = ''
as $$
declare
  s bigint := p_semente;
  ativos integer[] := '{}';
  livres integer[];
  resta integer := 10000;        -- ms que faltam
  ult integer := 0;              -- ms do jogo do último clique (ou da volta depois de perder)
  pts integer := 0;
  sem integer;                   -- pontos antes do 1º erro
  perdas integer := 0;
  livre boolean := false;        -- logo depois de continuar não exige os 25 ms
  b40 integer := 0;              -- pontos na última volta paga: +10 s a cada 40 contados dali
  ouro integer := -1; bomba integer := -1; bomba_ate integer := 0; chuva boolean := false;
  bf integer := 0; bo integer := 0; bb integer := 0; bonus integer := 0; novo integer;
  n integer := coalesce(array_length(p_tempos, 1), 0);
  i integer; k integer; dt integer; c integer;
begin
  if n = 0 or n <> coalesce(array_length(p_casas, 1), 0) or n > 50000 then return array[0, 0, 0]; end if;
  for k in 1..3 loop
    s := (s * 48271) % 2147483647;
    livres := public.fh_livres(ativos, -1, -1);
    ativos := ativos || livres[1 + (s % array_length(livres, 1))::integer];
  end loop;
  for i in 1..n loop
    c := coalesce(p_casas[i], -1);
    if i = 1 then
      if p_tempos[1] <> 0 then return array[0, 0, 0]; end if;
    else
      dt := p_tempos[i] - ult;
      if dt < 0 then exit; end if;
      -- o tempo acabou antes deste clique?
      while dt >= resta loop
        perdas := perdas + 1; sem := coalesce(sem, pts);
        if perdas > p_continuar then exit; end if;
        ult := ult + resta; resta := 10000; dt := p_tempos[i] - ult; livre := true; b40 := pts;
      end loop;
      if perdas > p_continuar then exit; end if;
      if dt < 25 and not livre then exit; end if;
      resta := resta - dt; ult := p_tempos[i];
    end if;
    livre := false;
    -- bomba: -2 s e -100 Cash (não é erro; se zerar o tempo, perdeu)
    if c >= 0 and c = bomba then
      bomba := -1; bonus := bonus - 100; resta := resta - 2000;
      if resta <= 0 then
        resta := 0; perdas := perdas + 1; sem := coalesce(sem, pts);
        if perdas > p_continuar then exit; end if;
        resta := 10000; livre := true; b40 := pts;
      end if;
      continue;
    end if;
    -- fora de um roxo (quadrado escuro, divisória = -1): perdeu
    if not (c = any(ativos)) then
      perdas := perdas + 1; sem := coalesce(sem, pts);
      if perdas > p_continuar then exit; end if;
      livre := true; resta := resta + 10000; b40 := pts;
      continue;
    end if;
    pts := pts + 1;
    if (pts - b40) % 40 = 0 then resta := resta + 10000; end if;
    if c = ouro then ouro := -1; resta := resta + 2000; bonus := bonus + 100; end if;
    ativos := array_remove(ativos, c); novo := -1;
    if chuva then
      if coalesce(array_length(ativos, 1), 0) = 0 then
        chuva := false;
        for k in 1..3 loop
          s := (s * 48271) % 2147483647;
          livres := public.fh_livres(ativos, c, bomba);
          novo := livres[1 + (s % array_length(livres, 1))::integer];
          ativos := ativos || novo;
        end loop;
      end if;
    else
      s := (s * 48271) % 2147483647;
      livres := public.fh_livres(ativos, c, bomba);
      novo := livres[1 + (s % array_length(livres, 1))::integer];
      ativos := ativos || novo;
    end if;
    if not chuva then
      if pts >= public.fh_lim(p_semente, bf, 'f') then
        bf := bf + 1; chuva := true; bomba := -1;
        ativos := array(select g from generate_series(0, 15) g);
      else
        if ouro < 0 and pts >= public.fh_lim(p_semente, bo, 'o') then bo := bo + 1; ouro := novo; end if;
        if bomba >= 0 and pts >= bomba_ate then bomba := -1; end if;
        if bomba < 0 and pts >= public.fh_lim(p_semente, bb, 'b') then
          bb := bb + 1;
          s := (s * 48271) % 2147483647;
          livres := public.fh_livres(ativos, c, -1);
          bomba := livres[1 + (s % array_length(livres, 1))::integer];
          bomba_ate := pts + 15;
        end if;
      end if;
    end if;
  end loop;
  return array[pts, coalesce(sem, pts), bonus];
end;
$$;
revoke execute on function public.fh_contar(integer, integer[], integer[], integer) from public, anon, authenticated;

-- 4b) Pagar Points para continuar depois de perder (100, 250, 500)
create or replace function public.fh_continuar(p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  pt public.fh_partidas;
  preco integer; saldo bigint;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a Twitch para continuar.'); end if;
  -- 15/12: continuar DESLIGADO a pedido (perdeu, perdeu). Para religar, apague a linha abaixo.
  return jsonb_build_object('ok', false, 'erro', 'Não dá mais pra continuar: perdeu, perdeu.');
  select * into pt from public.fh_partidas where id = p_id and perfil_id = eu for update;
  if not found or pt.terminada_em is not null then return jsonb_build_object('ok', false, 'erro', 'Essa partida já acabou.'); end if;
  if pt.continuacoes >= 3 then return jsonb_build_object('ok', false, 'erro', 'Você já continuou 3 vezes nesta partida.'); end if;
  preco := (array[100, 250, 500])[pt.continuacoes + 1];
  update public.perfis set points = points - preco where id = eu and points >= preco returning points into saldo;
  if not found then return jsonb_build_object('ok', false, 'erro', 'Você não tem ' || preco || ' Points.'); end if;
  update public.fh_partidas set continuacoes = continuacoes + 1 where id = pt.id;
  insert into public.extrato (perfil_id, moeda, quantidade, motivo)
  values (eu, 'points', -preco, 'Fast Hands: continuar (' || (pt.continuacoes + 1) || 'º erro)');
  return jsonb_build_object('ok', true, 'continuacoes', pt.continuacoes + 1, 'points', saldo);
end;
$$;
revoke execute on function public.fh_continuar(bigint) from public, anon;
grant execute on function public.fh_continuar(bigint) to authenticated;

-- 5) Emblemas de uma pessoa (pontos = melhor partida SEM ERRAR; partidas = quantas com pelo menos 1 ponto)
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

-- 6) Terminar a partida: o banco conta os pontos, paga o Cash e entrega emblemas
create or replace function public.fh_terminar(p_id bigint, p_tempos integer[], p_casas integer[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  pt public.fh_partidas;
  cash_ponto constant integer := 5;
  limite constant integer := 1000000;
  dur integer; real_ms bigint; pts integer; sem integer; bonus integer; r integer[]; hoje_cash integer; pago integer; saldo bigint; rec integer;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  antes text[]; novos jsonb;
begin
  if eu is null then return jsonb_build_object('ok', false, 'erro', 'Entre com a Twitch para ganhar prêmios.'); end if;
  select * into pt from public.fh_partidas where id = p_id and perfil_id = eu for update;
  if not found then return jsonb_build_object('ok', false, 'erro', 'Partida não encontrada.'); end if;
  if pt.terminada_em is not null then return jsonb_build_object('ok', false, 'erro', 'Essa partida já foi contada.'); end if;

  r := public.fh_contar(pt.semente, p_tempos, p_casas, pt.continuacoes);
  pts := r[1]; sem := r[2]; bonus := coalesce(r[3], 0);
  dur := coalesce(p_tempos[array_length(p_tempos, 1)], 0);
  real_ms := floor(extract(epoch from (now() - pt.iniciada_em)) * 1000)::bigint;
  -- partida mais comprida que o tempo de verdade = não vale
  if dur > real_ms + 1500 or real_ms > 6 * 3600 * 1000 then pts := 0; sem := 0; bonus := 0; end if;

  select coalesce(sum(cash), 0) into hoje_cash from public.fh_partidas
   where perfil_id = eu and (iniciada_em at time zone 'America/Sao_Paulo')::date = hoje;
  pago := greatest(0, least(pts * cash_ponto + bonus, limite - hoje_cash));

  update public.fh_partidas set terminada_em = now(), pontos = pts, pontos_sem_erro = sem, duracao_ms = dur, cash = pago where id = pt.id;
  if pago > 0 then
    update public.perfis set gold_coins = gold_coins + pago where id = eu;
    insert into public.extrato (perfil_id, moeda, quantidade, motivo)
    values (eu, 'gold_coins', pago, 'Fast Hands: ' || pts || (case when pts = 1 then ' ponto' else ' pontos' end));
  end if;

  select array_agg(emblema) into antes from public.perfil_emblemas where perfil_id = eu;
  perform public.atualizar_emblemas_fh(eu);
  select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'nome', e.nome, 'descricao', e.descricao) order by e.ordem), '[]'::jsonb)
    into novos
    from public.perfil_emblemas pe join public.emblemas e on e.id = pe.emblema
   where pe.perfil_id = eu and pe.emblema like 'fh-%' and not (pe.emblema = any(coalesce(antes, '{}')));

  select gold_coins into saldo from public.perfis where id = eu;
  select coalesce(max(pontos), 0) into rec from public.fh_partidas where perfil_id = eu;
  return jsonb_build_object('ok', true, 'pontos', pts, 'sem_erro', sem, 'cash', pago, 'gold_coins', saldo, 'recorde', rec,
    'cash_hoje', hoje_cash + pago, 'limite', limite, 'emblemas', novos);
end;
$$;
revoke execute on function public.fh_terminar(bigint, integer[], integer[]) from public, anon;
grant execute on function public.fh_terminar(bigint, integer[], integer[]) to authenticated;

-- 7) Meus números + top 10 recordes (desde 15/12 a conta do BNH também entra no top)
create or replace function public.fh_placar()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  eu uuid := auth.uid();
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  meu jsonb; top jsonb;
begin
  -- ranking: recorde (maior pontuação numa partida); empate = quem chegou primeiro.
  -- Vai os 50 primeiros e, se a pessoa logada estiver mais abaixo, a linha dela no fim.
  -- sem_erro e partidas servem para o site mostrar o emblema mais alto de cada tipo.
  select coalesce(jsonb_agg(jsonb_build_object('posicao', posicao, 'nome', nome, 'login', twitch_login, 'foto', foto_url,
                                               'pontos', rec, 'sem_erro', sem_erro, 'partidas', jogos, 'eu', id = eu) order by posicao), '[]'::jsonb)
    into top
    from (select p.id, coalesce(nullif(p.nome, ''), p.twitch_login, 'Sem nome') as nome, p.twitch_login, p.foto_url,
                 x.rec, x.sem_erro, x.jogos,
                 row_number() over (order by x.rec desc, x.quando asc) as posicao
            from (select f.perfil_id, max(f.pontos) as rec, max(f.pontos_sem_erro) as sem_erro,
                         count(*) filter (where f.pontos > 0) as jogos,
                         (select min(g.terminada_em) from public.fh_partidas g
                           where g.perfil_id = f.perfil_id and g.pontos = max(f.pontos)) as quando
                    from public.fh_partidas f where f.pontos > 0 group by f.perfil_id) x
            join public.perfis p on p.id = x.perfil_id) t
   where posicao <= 50 or id = eu;
  if eu is not null then
    select jsonb_build_object('recorde', coalesce(max(pontos), 0),
             'partidas', count(*) filter (where pontos > 0),
             'cash_hoje', coalesce(sum(cash) filter (where (iniciada_em at time zone 'America/Sao_Paulo')::date = hoje), 0),
             'limite', 1000000)
      into meu from public.fh_partidas where perfil_id = eu;
  end if;
  return jsonb_build_object('top', top, 'meu', meu);
end;
$$;
revoke execute on function public.fh_placar() from public;
grant execute on function public.fh_placar() to anon, authenticated;

notify pgrst, 'reload schema';

-- Conferência: os 20 emblemas
select id, nome, descricao from public.emblemas where id like 'fh-%' order by ordem;
