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
COPY index.html /usr/share/nginx/html/index.html
COPY privacidade.html /usr/share/nginx/html/privacidade.html
COPY mapa /usr/share/nginx/html/mapa
COPY parceiros /usr/share/nginx/html/parceiros
COPY personagem /usr/share/nginx/html/personagem
COPY guias-fundos /usr/share/nginx/html/guias-fundos
COPY premios /usr/share/nginx/html/premios
COPY logo /usr/share/nginx/html/logo
COPY ninja /usr/share/nginx/html/ninja
COPY outfit /usr/share/nginx/html/outfit
COPY caca /usr/share/nginx/html/caca
EXPOSE 8080
CMD ["/iniciar.sh"]
