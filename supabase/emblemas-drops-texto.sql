-- Emblemas dos drops do chat (22/12): os drops viraram sorteio, então mudam o título e o texto de baixo.
-- Quem já tem o emblema continua com ele. Pode rodar mais de uma vez.
update public.emblemas set nome = 'Profissional nos Drops I',   descricao = 'Resgatei o drop do chat 10 vezes.'  where id = 'drops-1';
update public.emblemas set nome = 'Profissional nos Drops II',  descricao = 'Resgatei o drop do chat 30 vezes.'  where id = 'drops-2';
update public.emblemas set nome = 'Profissional nos Drops III', descricao = 'Resgatei o drop do chat 100 vezes.' where id = 'drops-3';

select id, nome, descricao from public.emblemas where id like 'drops-%' order by ordem;
