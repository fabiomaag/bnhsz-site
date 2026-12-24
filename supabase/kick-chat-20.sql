-- 24/12: bônus de quem fala no chat da Kick baixa de 50% para 20%, igual ao da Twitch.
-- (O de sub já é 30% nas duas: ver kick-sub-30.sql.) O que já foi ganho não muda.
update public.assista_config set kick_chat_pct = 20 where id = 1;
