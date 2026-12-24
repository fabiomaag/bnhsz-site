-- 24/12: bônus da Kick: sub +60% e quem fala no chat +40% (na Twitch segue 30% e 20%).
-- Vale nos próximos ganhos. O que já foi ganho não muda.
update public.assista_config set kick_sub_pct = 60, kick_chat_pct = 40 where id = 1;
