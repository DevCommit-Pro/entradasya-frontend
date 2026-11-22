#!/usr/bin/env bash
# Instala Nginx y enlaza la configuración de EntradasYA! (Ubuntu / WSL).
# Uso: ./scripts/install.sh            (escucha en el puerto 80)
#      PORT=8080 ./scripts/install.sh  (por ejemplo, en la máquina local)
set -euo pipefail
cd "$(dirname "$0")/.."

PORT="${PORT:-80}"

# Recarga/arranca Nginx con systemd si existe; si no (WSL sin systemd), con service.
nginx_service() {
  if [ -d /run/systemd/system ]; then
    sudo systemctl "$1" nginx
  else
    sudo service nginx "$1"
  fi
}

sudo apt-get update
sudo apt-get install -y nginx

sudo cp nginx/snippets/entradasya-proxy.conf /etc/nginx/snippets/
sed "s/listen 80;/listen ${PORT};/" nginx/sites-available/entradasya.conf \
  | sudo tee /etc/nginx/sites-available/entradasya.conf > /dev/null
sudo ln -sf /etc/nginx/sites-available/entradasya.conf /etc/nginx/sites-enabled/entradasya.conf
sudo rm -f /etc/nginx/sites-enabled/default
sudo mkdir -p /var/www/entradasya

sudo nginx -t
if [ -d /run/systemd/system ]; then
  sudo systemctl enable --now nginx
  sudo systemctl reload nginx
else
  sudo service nginx start || true
  nginx_service reload
fi

echo "Nginx listo en el puerto ${PORT}. Publica la web con ./scripts/deploy-web.sh <ruta-al-dist>"
