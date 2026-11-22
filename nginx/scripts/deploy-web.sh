#!/usr/bin/env bash
# Publica el dist/ de la web en /var/www/entradasya y recarga Nginx.
# Uso: ./scripts/deploy-web.sh ../dist
set -euo pipefail
WEB_DIST="${1:?Uso: deploy-web.sh <ruta-al-dist>}"

if [ ! -f "$WEB_DIST/index.html" ]; then
  echo "No encuentro $WEB_DIST/index.html. ¿Corriste 'npm run build' en la web?" >&2
  exit 1
fi

sudo mkdir -p /var/www/entradasya
sudo rsync -a --delete "$WEB_DIST"/ /var/www/entradasya/
sudo nginx -t
if [ -d /run/systemd/system ]; then
  sudo systemctl reload nginx
else
  sudo service nginx reload
fi
echo "Web publicada en /var/www/entradasya"
