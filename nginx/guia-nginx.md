# Guía: Nginx para EntradasYA!

**Para:** quien arme el gateway de EntradasYA! (proyecto `nginx-entradas-ya`).
**Estado:** guía de trabajo. El contrato v1.2 deja la infraestructura y el gateway **fuera de la revisión actual**: todo lo de aquí es una propuesta para cuando los servicios estén listos, y los puertos y prefijos se confirman con cada grupo.

---

## 1. Dónde va y cuándo

| Pregunta | Respuesta |
|---|---|
| ¿Va en el repo de la web? | **No.** La web (`web-entradas-ya`) solo produce archivos estáticos en `dist/`. |
| ¿Dónde va? | En un **proyecto aparte**, `nginx-entradas-ya`, que versiona la configuración del gateway y los scripts para publicarla en el servidor Ubuntu. |
| ¿Por qué aparte? | Nginx es compartido por los 8 componentes: sirve la web y enruta a los 7 servicios. No pertenece a ningún grupo en particular, cambia por razones distintas que la web (puertos, servicios nuevos, TLS) y se despliega en el servidor, no en el navegador. |
| ¿Cuándo? | **Al final**, cuando cada grupo tenga su servicio corriendo con un puerto conocido y `GET /health` respondiendo. Mientras tanto, la web trabaja con mocks (`VITE_USE_MOCKS=true`). |

---

## 2. Qué hace Nginx en EntradasYA!

```
Navegador ──► Nginx :80
               ├── /                 → archivos de la web (dist/), con fallback a index.html
               ├── /api/auth/...     → auth       (127.0.0.1:4001)
               ├── /api/events...    → events     (127.0.0.1:4002)
               ├── /api/orders...    → orders     (127.0.0.1:4003)
               ├── /api/tickets...   → tickets    (127.0.0.1:4005)
               └── /api/checkin...   → checkin    (127.0.0.1:4007)

No se publican: payments (4004) ni notifications (4006). Solo los llama orders por la red interna.
Las rutas /internal/* de cada servicio tampoco se publican.
```

Reglas que la web da por hechas:
- La web llama siempre a `/api/<servicio>/...` (mismo origen), así que **no hace falta CORS**.
- Nginx **quita el prefijo `/api`** antes de reenviar: el servicio recibe `/events/{id}`, `/orders/mine`, etc. (contrato §1 y §5).
- El header `Authorization: Bearer …` debe llegar intacto a cada servicio.
- `POST /api/orders` envía además el header `Idempotency-Key`, que también debe llegar intacto.
- La web espera como máximo **8 s** por respuesta, y `orders` debe contestar en 6 s (contrato §20.1). El `proxy_read_timeout` puede ser más amplio (15 s) para no cortar antes que el servicio.

---

## 3. Estructura sugerida del proyecto `nginx-entradas-ya`

```
nginx-entradas-ya/
├── README.md                     Cómo instalar, probar y desplegar
├── contrato-api.md               Copia del contrato (referencia)
├── nginx/
│   ├── sites-available/
│   │   └── entradasya.conf       server principal
│   └── snippets/
│       └── entradasya-proxy.conf Encabezados y timeouts comunes de los proxys
├── scripts/
│   ├── install.sh                Instala Nginx y enlaza la configuración (Ubuntu)
│   ├── deploy-web.sh             Publica el dist/ de la web en /var/www/entradasya
│   └── smoke-test.sh             Pruebas con curl contra el gateway
└── .env.example                  Puertos de cada servicio (para documentar)
```

---

## 4. Configuración de referencia

### 4.1 `nginx/snippets/entradasya-proxy.conf`

```nginx
# Encabezados comunes para todos los servicios
proxy_http_version 1.1;
proxy_set_header Host              $host;
proxy_set_header X-Real-IP         $remote_addr;
proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_set_header Authorization     $http_authorization;
proxy_set_header Idempotency-Key   $http_idempotency_key;

proxy_connect_timeout 3s;
proxy_send_timeout    15s;
proxy_read_timeout    15s;
```

### 4.2 `nginx/sites-available/entradasya.conf`

```nginx
# Servicios (ajustar los puertos con cada grupo)
upstream ey_auth    { server 127.0.0.1:4001; }
upstream ey_events  { server 127.0.0.1:4002; }
upstream ey_orders  { server 127.0.0.1:4003; }
upstream ey_tickets { server 127.0.0.1:4005; }
upstream ey_checkin { server 127.0.0.1:4007; }

server {
    listen 80;
    server_name _;

    # ---------- Web (SPA) ----------
    root /var/www/entradasya;
    index index.html;

    # Las imágenes de eventos pueden viajar como data URL (~1,5 MB) en el JSON
    client_max_body_size 5m;

    # Archivos con hash: caché larga
    location /assets/ {
        try_files $uri =404;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # index.html nunca se cachea (para que cada despliegue se vea de inmediato)
    location = /index.html {
        add_header Cache-Control "no-cache";
    }

    # Cualquier ruta de la SPA (/mis-entradas, /porteria/…) vuelve a index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # ---------- API ----------
    # Sin barra final para que también coincidan /api/events?… y /api/orders?…
    # El rewrite quita /api: el servicio recibe /events/{id}, /orders/mine, etc.
    location /api/auth/ {
        rewrite ^/api/(.*)$ /$1 break;
        include snippets/entradasya-proxy.conf;
        proxy_pass http://ey_auth;
    }
    location /api/events {
        rewrite ^/api/(.*)$ /$1 break;
        include snippets/entradasya-proxy.conf;
        proxy_pass http://ey_events;
    }
    location /api/orders {
        rewrite ^/api/(.*)$ /$1 break;
        include snippets/entradasya-proxy.conf;
        proxy_pass http://ey_orders;
    }
    location /api/tickets {
        rewrite ^/api/(.*)$ /$1 break;
        include snippets/entradasya-proxy.conf;
        proxy_pass http://ey_tickets;
    }
    location /api/checkin {
        rewrite ^/api/(.*)$ /$1 break;
        include snippets/entradasya-proxy.conf;
        proxy_pass http://ey_checkin;
    }

    # Nunca exponer rutas internas, aunque algún servicio las monte bajo su prefijo
    location ~ ^/api/[^/]+/internal/ { return 404; }

    # Cualquier otro /api/... (por ejemplo, payments o notifications) no existe hacia afuera
    location /api/ {
        default_type application/json;
        return 404 '{"error":{"code":"not_found","message":"No encontramos lo que buscas."}}';
    }

    # Errores del gateway en el formato común del contrato (§4)
    error_page 502 503 504 = @service_down;
    location @service_down {
        default_type application/json;
        return 503 '{"error":{"code":"service_unavailable","message":"El servicio no responde. Intenta de nuevo en unos minutos."}}';
    }

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;
}
```

> El contrato propone los puertos 4001–4007, pero cada grupo puede elegir otro: lo único que cambia son los bloques `upstream`. Si un grupo prefiere montar sus rutas bajo `/api/<servicio>` (sin que Nginx quite el prefijo), se quita el `rewrite` **solo** en su `location`. Es el punto abierto 2 del contrato (§18).

---

## 5. Publicar la web

En el proyecto web:

```bash
# .env.production.local (no se sube al repo)
VITE_API_URL=/api
VITE_USE_MOCKS=false
VITE_API_TIMEOUT_MS=8000

npm ci
npm run build          # genera dist/
```

`scripts/deploy-web.sh` (en `nginx-entradas-ya`):

```bash
#!/usr/bin/env bash
set -euo pipefail
WEB_DIST="${1:?Uso: deploy-web.sh <ruta-al-dist>}"
sudo mkdir -p /var/www/entradasya
sudo rsync -a --delete "$WEB_DIST"/ /var/www/entradasya/
sudo nginx -t && sudo systemctl reload nginx
echo "Web publicada en /var/www/entradasya"
```

> Con `VITE_USE_MOCKS=false`, el archivo `mockServiceWorker.js` sigue presente en `dist/`, pero la web no lo registra. No afecta nada.

---

## 6. Instalar en el servidor Ubuntu

`scripts/install.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
sudo apt-get update
sudo apt-get install -y nginx
sudo cp nginx/snippets/entradasya-proxy.conf /etc/nginx/snippets/
sudo cp nginx/sites-available/entradasya.conf /etc/nginx/sites-available/
sudo ln -sf /etc/nginx/sites-available/entradasya.conf /etc/nginx/sites-enabled/entradasya.conf
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx
```

Comandos útiles:

| Para | Comando |
|---|---|
| Validar la configuración | `sudo nginx -t` |
| Aplicar cambios sin cortar conexiones | `sudo systemctl reload nginx` |
| Ver errores | `sudo tail -f /var/log/nginx/error.log` |
| Ver peticiones | `sudo tail -f /var/log/nginx/access.log` |

---

## 7. Probar el gateway (`scripts/smoke-test.sh`)

```bash
#!/usr/bin/env bash
BASE="${1:-http://localhost}"
check() { printf "%-45s %s\n" "$1" "$(curl -s -o /dev/null -w '%{http_code}' "$2")"; }

check "Web (index.html)"                 "$BASE/"
check "Ruta SPA (/mis-entradas)"         "$BASE/mis-entradas"
check "events: cartelera"                "$BASE/api/events?status=published"
check "auth: login sin cuerpo (400/401)" "$BASE/api/auth/login"
check "orders: sin token (401)"          "$BASE/api/orders/mine"
check "payments NO expuesto (404)"       "$BASE/api/payments/charge"
check "internal NO expuesto (404)"       "$BASE/api/events/internal/x"
```

Resultados esperados:
- web y ruta SPA → `200`;
- cartelera → `200`;
- `orders/mine` sin token → `401`;
- payments e internal → `404`.

Para el recorrido completo de la API (login, compra, check-in) usen el checklist del contrato (§17).

---

## 8. Desarrollo local con el backend real

Con Nginx corriendo en la máquina (por ejemplo, en el puerto 8080), en el proyecto web:

```bash
# .env.local
VITE_USE_MOCKS=false
VITE_DEV_PROXY_TARGET=http://localhost:8080
```

`npm run dev` reenvía `/api` a ese Nginx, igual que en el servidor. No hace falta tocar componentes.

---

## 9. Checklist antes de dar por listo el gateway

- [ ] Cada grupo confirmó su puerto y si su servicio espera las rutas con o sin `/api`.
- [ ] `GET /health` de cada servicio responde desde el servidor (`curl http://127.0.0.1:400X/health`).
- [ ] `sudo nginx -t` sin errores.
- [ ] La web carga en `/` y una ruta profunda (`/mis-entradas`) no da 404.
- [ ] Los headers `Authorization` e `Idempotency-Key` llegan a los servicios (revisen sus logs).
- [ ] payments, notifications y `/internal/*` no son accesibles desde afuera.
- [ ] Un servicio apagado devuelve `503` en JSON con el formato del contrato, no una página HTML.
- [ ] El checklist de curl del contrato (§17) pasa contra `http://<servidor>/api`.
- [ ] Si más adelante agregan HTTPS (certbot), redirigir el puerto 80 al 443.

---

## 10. Puntos a acordar con los grupos

| Tema | Propuesta |
|---|---|
| Puertos | 4001 auth, 4002 events, 4003 orders, 4004 payments, 4005 tickets, 4006 notifications, 4007 checkin |
| Prefijo | Nginx quita `/api`; cada servicio implementa `/auth/...`, `/events/...`, etc. |
| Rutas internas | Cada servicio expone `/internal/*` solo en `127.0.0.1` o protegido con `X-Internal-Key` |
| Salud | `GET /health` en todos los servicios |
| Tamaño de las peticiones | 5 MB (por las imágenes de eventos en data URL, mientras no se acuerde otra forma de subirlas) |
