# Site do BNH na Fly.io: nginx entrega os arquivos do site
# e um servidor pequeno (Node) cuida do "Assista e ganhe" (/api/).
FROM node:22-alpine AS node

FROM nginx:1.27-alpine
# traz o Node (e as duas bibliotecas que ele usa) da imagem oficial do Node
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/lib/libstdc++.so.6* /usr/lib/
COPY --from=node /usr/lib/libgcc_s.so.1 /usr/lib/
COPY fly/nginx.conf /etc/nginx/conf.d/default.conf
COPY fly/iniciar.sh /iniciar.sh
COPY servidor/servidor.mjs /app/servidor.mjs
# a página (index.html) é montada aqui juntando as partes (css/, js/, img/, fontes/) com montar.mjs
COPY pagina.html montar.mjs /tmp/site/
COPY css /tmp/site/css
COPY js /tmp/site/js
COPY img /tmp/site/img
COPY fontes /tmp/site/fontes
RUN node /tmp/site/montar.mjs /usr/share/nginx/html && rm -rf /tmp/site
COPY privacidade.html /usr/share/nginx/html/privacidade.html
COPY mapa /usr/share/nginx/html/mapa
COPY parceiros /usr/share/nginx/html/parceiros
COPY personagem /usr/share/nginx/html/personagem
COPY guias-fundos /usr/share/nginx/html/guias-fundos
COPY premios /usr/share/nginx/html/premios
COPY logo /usr/share/nginx/html/logo
COPY outfit /usr/share/nginx/html/outfit
COPY outfit-andar /usr/share/nginx/html/outfit-andar
COPY hordas /usr/share/nginx/html/hordas
COPY fundo /usr/share/nginx/html/fundo
EXPOSE 8080
CMD ["/iniciar.sh"]
