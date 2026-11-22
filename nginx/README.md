# nginx-entradas-ya

Gateway Nginx de **EntradasYA!**. Sirve la web (`dist/` de `web-entradas-ya`) y reenvía cada `/api/<servicio>` a su servicio del backend, quitando el prefijo `/api`.

```
Navegador ──► Nginx :80
               ├── /               → web (dist/), con fallback a index.html
               ├── /api/auth/...   → auth     (127.0.0.1:4001)
               ├── /api/events...  → events   (127.0.0.1:4002)
               ├── /api/orders...  → orders   (127.0.0.1:4003)
               ├── /api/tickets... → tickets  (127.0.0.1:4005)
               └── /api/checkin... → checkin  (127.0.0.1:4007)
```

payments (4004), notifications (4006) y las rutas `/internal/*` **no** se publican (devuelven 404).
Si un servicio está apagado, Nginx responde `503` en JSON con el formato del contrato.

## Inicio rápido

```bash
# Desde la carpeta nginx/ del repositorio del frontend:
cd nginx
chmod +x scripts/*.sh

PORT=8080 ./scripts/install.sh                    # local (en el servidor: ./scripts/install.sh, puerto 80)
./scripts/deploy-web.sh ../dist                   # antes: npm run build en la raíz del frontend (ver paso 2)
./scripts/smoke-test.sh http://localhost:8080
```

Abre `http://localhost:8080` en el navegador. El detalle de cada paso está más abajo.

## Estructura

| Archivo | Para qué |
|---|---|
| `nginx/sites-available/entradasya.conf` | Configuración principal (web + rutas `/api`) |
| `nginx/snippets/entradasya-proxy.conf` | Encabezados y timeouts comunes de los proxys |
| `scripts/install.sh` | Instala Nginx y aplica la configuración |
| `scripts/deploy-web.sh` | Publica el `dist/` de la web en `/var/www/entradasya` |
| `scripts/smoke-test.sh` | Pruebas rápidas con curl |
| `.env.example` | Puertos de cada servicio (documentación) |
| `contrato-api.md` / `guia-nginx.md` | Contrato de la API y guía completa del gateway |

## Requisitos

- Ubuntu (servidor o WSL) con `sudo`.
- Los servicios del backend corriendo en sus puertos y respondiendo `GET /health`
  (`curl http://127.0.0.1:4002/health`). Sin ellos la web carga igual, pero las rutas `/api` dan `503`.

## Cómo ejecutarlo

### 1. Instalar Nginx y la configuración

```bash
chmod +x scripts/*.sh
./scripts/install.sh               # servidor: escucha en el puerto 80
PORT=8080 ./scripts/install.sh     # máquina local: escucha en el 8080
```

Después de cambiar algo en `nginx/`, vuelve a correr `install.sh` para aplicarlo.

### 2. Publicar la web

En la raíz del frontend, crea `.env.production.local`:

```bash
VITE_API_URL=/api
VITE_USE_MOCKS=false
VITE_API_TIMEOUT_MS=8000
```

y compila y publica:

```bash
npm ci && npm run build
cd nginx && ./scripts/deploy-web.sh ../dist
```

### 3. Probar

```bash
./scripts/smoke-test.sh                        # http://localhost
./scripts/smoke-test.sh http://localhost:8080  # si instalaste con PORT=8080
```

Esperado: web y ruta SPA `200`, cartelera `200`, `orders/mine` sin token `401`, payments e internal `404`.
El script termina con error si alguna prueba falla.

## Conectar la web en desarrollo con el backend real

Con Nginx corriendo en local en el puerto 8080 (`PORT=8080 ./scripts/install.sh`) y los servicios levantados, en la raíz del frontend crea `.env.local`:

```bash
VITE_USE_MOCKS=false
VITE_DEV_PROXY_TARGET=http://localhost:8080
```

`npm run dev` reenvía `/api` a ese Nginx, igual que en el servidor. No hace falta tocar la web.

## Ajustes frecuentes

- **Otro puerto para un servicio:** cambia su bloque `upstream` en `nginx/sites-available/entradasya.conf` (y `.env.example`).
- **Un servicio que espera las rutas con `/api`:** quita la línea `rewrite` solo en el `location` de ese servicio.

## Comandos útiles

| Para | Comando |
|---|---|
| Validar la configuración | `sudo nginx -t` |
| Aplicar cambios sin cortar conexiones | `sudo systemctl reload nginx` (en WSL: `sudo service nginx reload`) |
| Ver errores | `sudo tail -f /var/log/nginx/error.log` |
| Ver peticiones | `sudo tail -f /var/log/nginx/access.log` |

El checklist para dar por listo el gateway y los puntos a acordar con cada grupo están en [guia-nginx.md](guia-nginx.md) (§9 y §10).
