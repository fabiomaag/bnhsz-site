# Site do BNH (bnhsz.com.br)

Site de uma página só. A página que vai ao ar (`index.html`) **não fica no repositório**: ela é montada
juntando as partes abaixo com `node montar.mjs` (o Dockerfile faz isso sozinho no `fly deploy`).
**Nunca crie nem edite um `index.html` na raiz**: edite a parte certa.

## Onde fica cada coisa

- `pagina.html`: o HTML (topo com logo, menu lateral, caixa do meio `main.principal` com a
  página inicial `#inicio` e as páginas `#recompensas`, `#loja`, `#baus`, `#rankings`, `#parceiros`..., e os 4 painéis `aside.direita`).
  Cada aba do menu abre uma página (`section.pagina`); a página inicial por enquanto só tem o espaço reservado.
  As marcações `<!--@incluir ...-->` puxam o CSS e o JS; procure a seção pelo `id`.
- `css/` (todos os arquivos viram um único `<style>`, em ordem alfabética; a ordem importa):
  `00-fontes-cores-e-base` (fontes, cores `--roxo` etc.), `01-pagina-inicial` (header, hero, Parceiros, Guias, rodapé; "Quem é o BNH" foi tirada em 05/12),
  `02-menu-lateral`, `03-login-minha-conta`, `04-level-hunts-leveling`, `05-rankings`, `06-loja-leveling-e-baus-da-loja`
  (+ imagens dos baús/chaves), `07-pagina-baus`, `09-foto-resgate-admin`,
  `10-moedas` (Points, Rubini, Cash, ícones dos cartões), `11-extensao-assista-e-ganhe`, 
  `13-barra-de-cima-e-calendario`, `14-loja`, `15-set-outfit`, `15b-inventario` (janela Inventário da Minha conta), `15c-perfil-publico` (perfil público + emblemas: imagens `img/emblema-<id>.png` 52x52, variável `--emblema-<id>`; desde 14/12 também a Minha conta: comentário em janela, caixas Emblemas/Extrato que abrem ao clicar, até 5 emblemas equipados no perfil público, SQL supabase/emblemas-equipados.sql), `15d-guias-presets-hunt` (Guias > Como correr hunt?: 7 hunts, Knight e Druid, charms; e as caixas largas da aba Guias `.gu-box`), `15g-guia-wheel` (Guias > Wheel of Destiny), `15h-games` (aba Games + jogo Fast Hands), `16-logo-animada`,
  `17-layout-tres-colunas` (layout de 05/12: fundo com a arte, logo centralizado, coluna do meio com painel de cima + página; "Últimas atualizações" foi tirada em 05/12,
  3 colunas: menu | caixa do meio | 4 painéis da direita; vale sobre os anteriores), `18-auras` (auras: moldura animada em volta da foto, Meu outfit, Rankings e Top 5; classes `aura aura-<id>`; no fim, os 8 quadros dos Baús da Loja `aura-madeira`..`aura-diamante` com pregos/joias nos cantos e bônus de Cash/EXP, SQL supabase/auras-baus-loja.sql), `19-overlay-baus` (overlay da live no OBS: `bnhsz.com.br/?overlay=baus`, fundo transparente), `19b-overlay-drops` (overlay dos drops do chat: `?overlay=drops`), `19c-overlay-espectadores` (overlay de espectadores: `?overlay=espectadores`), `20-painel-admin` (abas Resgates/Enviar/Extrato do painel ADMIN).
- `js/principal/`: o script principal (login Supabase e quase tudo que depende da conta). É **uma função só**
  `(function(){ ... })();` cortada em pedaços: `01-login` abre a função e `19-rankings-e-inicio` fecha.
  Os pedaços **não funcionam sozinhos**; são juntados em ordem. Variáveis de um pedaço valem nos outros.
  Pedaços: 01-login, 02-barra-de-cima, 03-level-e-hunts, 04-farm-pela-twitch, 05-status-farm (só atualiza os passos do Assista e ganhe;
  o botão Status do farm e o aviso "não está farmando" saíram em 05/12), 07-assista-passos, 08-loja-rubini-coins, 09-loja-premios, 09b-loja-pix (Loja > PIX: 4 ofertas R$5/10/25/50 em Points, pedido com chave PIX, admin marca pago; SQL supabase/loja-pix.sql), 10-loja-leveling, 11-pagina-baus, 12-baus-da-loja,
  13-recompensas-diarias, 14-foto-de-perfil, 15-set-outfit (+ aba Auras; SQL supabase/auras.sql), 15b-inventario (baús, chaves e itens de outfit/addon; abre baú, aplica item na conta, usa outfit; SQL supabase/inventario-outfits.sql), 16-resgatar-rubini, 17-admin-resgates, 17b-admin-painel (painel ADMIN: abas Resgates/Enviar/Extrato; o botão do menu chama "Admin"; enviar moedas/itens/emblemas pra qualquer pessoa pela função admin_enviar e ver o extrato de qualquer um; SQL supabase/admin-painel.sql),
  18-admin-premios, 18c-fast-hands (Games > Fast Hands: grade 4x4; as regras do jogo são REFEITAS no banco em fh_contar, SQL supabase/fast-hands.sql: mudou aqui, mude lá), 19-rankings-e-inicio (5 abas; Divulgadores e Emblemas só na página, não no Top 5; SQL supabase/ranking-emblemas.sql). 12b-overlay-baus: overlay da live (`?overlay=baus`, `&teste=1` mostra aberturas de mentira): "<nome> acabou de abrir um Baú X" + a roleta do 12 (rlGirar com palco próprio), lendo a função overlay_baus a cada 4 s (SQL supabase/overlay-baus.sql). 12c-overlay-drops: overlay dos drops do chat (`?overlay=drops`, `&teste=1&seg=N&item=<id>` para testar): "DROP EM 60 SEGUNDOS", ícone do item e !resgatar (sem contador desde 09/12), lendo /api/drop-agora do servidor a cada 2 s. 11-pagina-baus tem também os Baús Diário/Semanal/Mensal por horas de live (SQL supabase/baus-por-horas.sql, tabela assistido_dia preenchida por gatilho na assistido).
- `js/*.js` (scripts separados, cada um em seu lugar no `pagina.html`): `player-twitch-e-animacoes`,
  `contato-parceiros`, `painel-parcerias` (painel Parcerias que alterna), `personagem-guias`, `overlay-espectadores` (overlay do OBS `bnhsz.com.br/?overlay=espectadores`, fundo transparente, visual limpo sem caixa: ícone da Twitch + número e à direita ícone da Kick + número (sem total; plataforma fora do ar some), números contando suave; lê /api/espectadores a cada 15 s; `&teste=1` mostra números de mentira; fora desse endereço não faz nada; incluído logo no começo do `<body>`), `guias-presets-hunt` (Guias > PvP > Presets para correr hunt: os 7 botões e as 7 páginas `#pvp-h-<hunt>` com seletor de vocação; textos e imagens dos presets ficam dentro dele, em `PRESETS`), `guia-wheel` (Guias > Wheel of Destiny, página `#guia-wheel`: montador da Roda do Destino das 5 vocações, igual à roda do jogo (inverno 2026); fatias na ordem do código oficial em `FATIAS`, vizinhas em `VIZ`, magias/revelações por vocação em `VOC`, roda recomendada do BNH em `BNH_RODAS`; desenhada com as imagens oficiais do planejador do tibia.com em `mapa/wheel/` (fundo, frente por vocação, cantos 0-3 = estágio, folhas de ícones), montada como no jogo (roda de 522 px); importa/exporta o código do planejador do tibia.com; link `?roda=<código>&lv=<level>#guia-wheel`).
- `img/` e `fontes/`: imagens e fontes **embutidas** na página. No código aparecem como
  `@embutir/img/nome.png` e o `montar.mjs` troca pelo conteúdo da imagem. Para trocar uma imagem, troque o arquivo.
- Imagens grandes servidas como arquivo (não embutidas): `fundo/`, `guias-fundos/`, `logo/`, `mapa/`, `outfit/`,
  `parceiros/`, `personagem/`, `premios/` (cada pasta nova precisa de um `COPY` no `Dockerfile`).
- `privacidade.html`: página separada. `extensao/`: extensão do Chrome. `servidor/`: servidor do Assista e ganhe (/api/): farm pela Twitch (lista de quem está no chat da live, de 5 em 5 min) e drops no chat (09/12: 4 por hora, todos "no chão" com 60 s de contagem antes do `!resgatar`; /api/drop-agora alimenta o overlay; SQL supabase/drops-twitch.sql) e o emblema Cadeira (17/12: quem manda `!cadeira` no chat da Twitch, registrarCadeira chama registrar_cadeira; SQL supabase/emblemas-cadeira-fh-god.sql, que também dá o emblema fh-god ao top 1 do Fast Hands) e /api/espectadores (16/12: espectadores da Twitch pela Helix e da Kick pela API oficial, `api.kick.com/public/v1/channels?slug=bnhsz` com chave de app; busca de 30 em 30 s só enquanto o overlay estiver aberto; se uma falhar, a outra aparece normal; chaves da Kick nos secrets da Fly `KICK_CLIENT_ID`/`KICK_CLIENT_SECRET`, nunca no código; sem elas só a Twitch aparece).
  `supabase/`: SQL do banco (o usuário roda no Supabase). `fly/` + `fly.toml` + `Dockerfile`: hospedagem na Fly.

## Ver e publicar

- Prévia: `node montar.mjs` gera `publicar/index.html` (pasta ignorada pelo git). Para abrir com as imagens das
  pastas, sirva a raiz do repositório com `publicar/index.html` copiado para lá (ou use o Docker).
- Publicar: `fly deploy` (veja as notas do projeto sobre o contorno do Docker Hub). Se publicar só a página em cima
  da imagem atual, rode `node montar.mjs` antes e copie `publicar/index.html` para `/usr/share/nginx/html/index.html`.
