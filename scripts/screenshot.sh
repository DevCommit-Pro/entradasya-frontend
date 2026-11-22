#!/usr/bin/env bash
# Captura una ruta de la app con Chrome headless esperando en tiempo real
# (los flags --timeout/--virtual-time-budget congelan las peticiones asíncronas).
#
# Uso: scripts/screenshot.sh <ruta> <salida.png> [ancho=1280] [alto=1600] [espera_ms=5000]
#   ruta: por ejemplo "/" o "/mis-entradas?demo=customer"
# Variables: APP_URL (por defecto http://localhost:5174), CHROME (ruta a chrome)
#
# Requiere scripts/screenshot-server.py corriendo (sirve la página contenedora en :5199).
set -euo pipefail

ROUTE="$1"
OUT="$2"
WIDTH="${3:-1280}"
HEIGHT="${4:-1600}"
WAIT="${5:-5000}"
APP_URL="${APP_URL:-http://localhost:5174}"
CHROME="${CHROME:-/mnt/c/Program Files/Google/Chrome/Application/chrome.exe}"

ENC_URL=$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1], safe=""))' "${APP_URL}${ROUTE}")
OUT_DIR=$(cd "$(dirname "$OUT")" && pwd)
WIN_OUT="$(wslpath -w "$OUT_DIR")\\$(basename "$OUT")"

timeout 90 "$CHROME" --headless=new --disable-gpu --hide-scrollbars \
  --window-size="${WIDTH},${HEIGHT}" \
  --screenshot="$WIN_OUT" \
  "http://localhost:5199/wrap?u=${ENC_URL}&w=${WIDTH}&h=${HEIGHT}&ms=${WAIT}" >/dev/null 2>&1
