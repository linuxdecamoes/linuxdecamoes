#!/usr/bin/env bash
# Headers WebSocket para o Terminal Lab — APENAS o vhost linuxdecamoes.com.
#
# Contexto: o handshake WS /api/terminal/ws devolve 404 via NGINX (o backend
# responde 101 diretamente) porque o location /api/ não encaminha os headers
# de upgrade. A CI não tem sudo passwordless, por isso o patch é manual.
#
# Garantias de âmbito (o NGINX desta VPS serve vários sites):
#   1. Só toca em /etc/nginx/sites-enabled/linuxdecamoes.conf (validado por
#      'server_name linuxdecamoes.com' dentro do próprio ficheiro).
#   2. Exige exatamente 1 bloco 'location /api/ {' — caso contrário aborta.
#   3. Backup antes de editar; nginx -t global antes do reload (se quebrar
#      qualquer coisa, não há reload e os outros sites ficam intocados);
#      rollback automático do ficheiro se o teste falhar.
#
# Uso (na VPS): sudo bash scripts/nginx-ws-headers.sh
set -euo pipefail

CONF="/etc/nginx/sites-enabled/linuxdecamoes.conf"

if [ "$(id -u)" != "0" ]; then
  echo "ERRO: precisa de root — executa: sudo bash scripts/nginx-ws-headers.sh" >&2
  exit 1
fi

if [ ! -f "$CONF" ]; then
  echo "ERRO: $CONF nao existe — nada a fazer" >&2
  exit 1
fi

# Garante que o ficheiro é mesmo o vhost certo (âmbito estrito).
if ! grep -q "server_name linuxdecamoes.com" "$CONF"; then
  echo "ERRO: $CONF nao tem 'server_name linuxdecamoes.com' — abortado (ambito)" >&2
  exit 1
fi

BLOCKS=$(grep -c "location /api/ {" "$CONF" || true)
if [ "$BLOCKS" != "1" ]; then
  echo "ERRO: esperava 1 bloco 'location /api/ {', encontrei $BLOCKS — abortado (aplicar a mao)" >&2
  exit 1
fi

API_BLOCK=$(awk '/location \/api\//{f=1} f{print} f&&/}/{exit}' "$CONF")
if echo "$API_BLOCK" | grep -q "proxy_set_header Upgrade"; then
  echo "Headers WS ja presentes em $CONF — nada a fazer."
  exit 0
fi

echo "=== Bloco location /api/ atual ==="
echo "$API_BLOCK"
echo "================================="

BACKUP="/root/nginx-linuxdecamoes.conf.bak.$(date +%Y%m%d%H%M%S)"
cp -p "$CONF" "$BACKUP"
echo "Backup: $BACKUP"

cat > /tmp/ws-headers-linuxdecamoes.conf <<'HEADERS'
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
HEADERS

sed -i "/location \/api\/ {/r /tmp/ws-headers-linuxdecamoes.conf" "$CONF"

# Validação global: se ANYTHING quebrar (este vhost ou outro), o nginx -t
# falha e NAO ha reload — os restantes sites ficam intocados.
if ! nginx -t; then
  cp -p "$BACKUP" "$CONF"
  echo "ERRO: nginx -t falhou — config restaurada do backup. Nada aplicado." >&2
  exit 1
fi

systemctl reload nginx
echo "NGINX-OK — headers WS aplicados apenas ao vhost linuxdecamoes.com."
echo "Testar: /lab com sessao iniciada (o terminal deve ligar)."
