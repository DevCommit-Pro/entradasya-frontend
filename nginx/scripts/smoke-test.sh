#!/usr/bin/env bash
# Pruebas rápidas con curl contra el gateway.
# Uso: ./scripts/smoke-test.sh [http://localhost]
BASE="${1:-http://localhost}"
FAILS=0

# check <descripción> <url> <códigos esperados separados por |>
check() {
  local code
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$2")"
  if [[ "|$3|" == *"|$code|"* ]]; then
    printf "OK     %-40s %s\n" "$1" "$code"
  else
    printf "FALLA  %-40s %s (esperado %s)\n" "$1" "$code" "$3"
    FAILS=$((FAILS + 1))
  fi
}

echo "Gateway: $BASE"
check "Web (index.html)"            "$BASE/"                             "200"
check "Ruta SPA (/mis-entradas)"    "$BASE/mis-entradas"                 "200"
check "events: cartelera"           "$BASE/api/events?status=published"  "200"
check "auth: login sin cuerpo"      "$BASE/api/auth/login"               "400|401|404|405"
check "orders: sin token"           "$BASE/api/orders/mine"              "401"
check "payments NO expuesto"        "$BASE/api/payments/charge"          "404"
check "internal NO expuesto"        "$BASE/api/events/internal/x"        "404"

if [ "$FAILS" -gt 0 ]; then
  echo "$FAILS prueba(s) fallaron. Un 503 indica que ese servicio no está corriendo."
  exit 1
fi
echo "Todo OK."
