#!/bin/sh
# Liga o servidor do "Assista e ganhe" (Node) e o site (nginx) juntos.
# Se o Node cair, ele volta sozinho depois de 3 segundos.
( while true; do node /app/servidor.mjs; echo "servidor caiu, religando..."; sleep 3; done ) &
exec nginx -g 'daemon off;'
