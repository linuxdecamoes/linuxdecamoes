#!/usr/bin/env bash
# Faz o HTTP-01 do certbot funcionar no vhost linuxdecamoes.com:
#   Parte 1 (bloco 443): location ^~ /.well-known/acme-challenge/ servindo
#            o webroot do certbot (/var/www/certbot).
#   Parte 2 (bloco :80): o vhost NÃO tinha server block em porta 80 — o
#            desafio HTTP-01 (e qualquer http:// de utilizador) caía no
#            catchall (server_name _) com 404, e o Let's Encrypt falhava
#            nos dois domínios (causa da expiração do cert a 22/10/2026).
#            O bloco novo serve o webroot e faz 301 para https no resto.
#
# Garantias de âmbito (o NGINX desta VPS serve vários sites):
#   1. Só toca em /etc/nginx/sites-enabled/linuxdecamoes.conf (validado por
#      'server_name linuxdecamoes.com' dentro do próprio ficheiro).
#   2. Parte 1 exige exatamente 1 bloco 'location /api/ {' como âncora.
#   3. Backup único antes de qualquer mudança; nginx -t global antes do
#      reload (sem reload se falhar — os outros sites ficam intocados);
#      rollback automático se a inserção/validação falhar.
#   Idempotente: cada parte salta se já estiver aplicada.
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

NEED_443=0
NEED_80=0
grep -q "acme-challenge" "$CONF" || NEED_443=1
grep -q "listen 80;" "$CONF" || NEED_80=1

if [ "$NEED_443" = "0" ] && [ "$NEED_80" = "0" ]; then
  echo "Ambas as partes ja aplicadas em $CONF — nada a fazer."
  exit 0
fi

if [ "$NEED_443" = "1" ]; then
  BLOCKS=$(grep -c "location /api/ {" "$CONF" || true)
  if [ "$BLOCKS" != "1" ]; then
    echo "ERRO: esperava 1 bloco 'location /api/ {', encontrei $BLOCKS — abortado (aplicar a mao)" >&2
    exit 1
  fi
fi

BACKUP="/root/nginx-linuxdecamoes.conf.bak.$(date +%Y%m%d%H%M%S)"
cp -p "$CONF" "$BACKUP"
echo "Backup: $BACKUP (parte 443=$NEED_443, parte 80=$NEED_80)"

if [ "$NEED_443" = "1" ]; then
  # Insere o location ANTES do 'location /api/ {' (mesmo server block 443).
  # O ^~ vence o location / (proxy para o frontend).
  sed -i '/location \/api\/ {/i\        location ^~ /.well-known/acme-challenge/ {\n            root /var/www/certbot;\n        }' "$CONF"
fi

if [ "$NEED_80" = "1" ]; then
  cat >> "$CONF" <<'BLOCK80'

# HTTP-01 (certbot webroot) + redirect para https — adicionado por
# scripts/nginx-acme-webroot.sh (2026-12-10). Antes disto o :80 caía no
# catchall (server_name _) com 404 e o desafio do Let's Encrypt falhava.
server {
    listen 80;
    listen [::]:80;
    server_name linuxdecamoes.com www.linuxdecamoes.com;

    location ^~ /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 301 https://$host$request_uri;
    }
}
BLOCK80
fi

# Verificação das duas marcas antes de validar/recarregar.
if ! grep -q "acme-challenge" "$CONF" || ! grep -q "listen 80;" "$CONF"; then
  cp -p "$BACKUP" "$CONF"
  echo "ERRO: inserção incompleta — config restaurada do backup" >&2
  exit 1
fi

if ! nginx -t; then
  cp -p "$BACKUP" "$CONF"
  echo "ERRO: nginx -t falhou — config restaurada do backup. Nada aplicado." >&2
  exit 1
fi

systemctl reload nginx
echo "NGINX-OK — webroot acme + bloco :80 aplicados apenas ao vhost linuxdecamoes.com."
echo "Agora: sudo certbot renew --cert-name linuxdecamoes.com && sudo systemctl reload nginx"
