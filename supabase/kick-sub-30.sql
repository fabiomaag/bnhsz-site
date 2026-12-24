-- 24/12: bônus de sub na Kick baixa de 50% para 30%, igual ao da Twitch.
-- O bônus de quem fala no chat da Kick continua em 50%. O que já foi ganho não muda.
update public.assista_config set kick_sub_pct = 30 where id = 1;
