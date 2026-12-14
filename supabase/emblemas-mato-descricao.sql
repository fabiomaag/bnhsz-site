-- Emblemas "Eu estava lá quando tudo era mato..." (14/12): descrição nova.
-- O título continua o mesmo. Só muda o texto de baixo. Pode rodar mais de uma vez.
update public.emblemas set descricao = 'Eu fui um dos 100 primeiros a participar do site...'   where id = 'mato';
update public.emblemas set descricao = 'Eu fui um dos 500 primeiros a participar do site...'   where id = 'mato-500';
update public.emblemas set descricao = 'Eu fui um dos 1.000 primeiros a participar do site...' where id = 'mato-1000';

select id, nome, descricao from public.emblemas where id like 'mato%' order by ordem;
