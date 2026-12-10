#!/usr/bin/env bash
# Serve o webroot do certbot (.well-known/acme-challenge) no vhost
# linuxdecamoes.com — necessário para a renovação HTTP-01. A config de
# renovação usa authenticator=webroot com /var/www/certbot; sem este
# location o vhost devolve 404 no caminho do desafio e a renovação
# automática falha desde ~2026-09 (causa da expiração do cert a 22/10).
#
# Garantias de âmbito (o NGINX desta VPS serve vários sites):
#   1. Só toca em /etc/nginx/sites-enabled/linuxdecamoes.conf (validado por
#      'server_name linuxdecamoes.com' dentro do próprio ficheiro).
#   2. Exige exatamente 1 bloco 'location /api/ {' como âncora — caso
#      contrário aborta.
#   3. Backup antes de editar; nginx -t global antes do reload (sem reload
#      se falhar — os outros sites ficam intocados); rollback se o sed não
#      inserir.
#
# Uso (na VPS): sudo bash scripts/nginx-acme-webroot.sh
set -euo pipefail

CONF="/etc/nginx/sites-enabled/linuxdecamoes.conf"

if [ "$(id -u)" != "0" ]; then
  echo "ERRO: precisa de root — executa: sudo bash scripts/nginx-acme-webroot.sh" >&2
  exit 1
fi

if [ ! -f "$CONF" ]; then
  echo "ERRO: $CONF nao existe — nada a fazer" >&2
  exit 1
fi

if ! grep -q "server_name linuxdecamoes.com" "$CONF"; then
  echo "ERRO: $CONF nao tem 'server_name linuxdecamoes.com' — abortado (ambito)" >&2
  exit 1
fi

if grep -q "acme-challenge" "$CONF"; then
  echo "Location acme-challenge ja presente em $CONF — nada a fazer."
  exit 0
fi

BLOCKS=$(grep -c "location /api/ {" "$CONF" || true)
if [ "$BLOCKS" != "1" ]; then
  echo "ERRO: esperava 1 bloco 'location /api/ {', encontrei $BLOCKS — abortado (aplicar a mao)" >&2
  exit 1
fi

BACKUP="/root/nginx-linuxdecamoes.conf.bak.$(date +%Y%m%d%H%M%S)"
cp -p "$CONF" "$BACKUP"
echo "Backup: $BACKUP"

# Insere o location ANTES do 'location /api/ {' (mesmo server block 443).
# O HTTP-01 segue o 301 para https e é servido daqui; o ^~ vence o
# location / (proxy para o frontend).
sed -i '/location \/api\/ {/i\        location ^~ /.well-known/acme-challenge/ {\n            root /var/www/certbot;\n        }' "$CONF"

if ! grep -q "acme-challenge" "$CONF"; then
  cp -p "$BACKUP" "$CONF"
  echo "ERRO: sed nao inseriu o location — config restaurada do backup" >&2
  exit 1
fi

if ! nginx -t; then
  cp -p "$BACKUP" "$CONF"
  echo "ERRO: nginx -t falhou — config restaurada do backup. Nada aplicado." >&2
  exit 1
fi

systemctl reload nginx
echo "NGINX-OK — webroot acme-challenge servido apenas no vhost linuxdecamoes.com."
echo "Agora: sudo certbot renew --cert-name linuxdecamoes.com && sudo systemctl reload nginx"
