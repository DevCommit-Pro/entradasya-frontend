# EntradasYA! — Web

Aplicación web de EntradasYA!, una plataforma de venta de entradas para eventos. Es la interfaz para clientes, organizadores y porteros, y se conecta con los servicios del backend a través de Nginx.

**Equipo:** DevCommit (grupo 1).

## Requisitos

- Node.js 22.22 o superior
- npm

## Instalación

```bash
npm install
cp .env.example .env.local
```

## Variables de entorno

| Variable | Por defecto | Descripción |
|---|---|---|
| `VITE_API_URL` | `/api` | URL base de la API (Nginx enruta cada servicio bajo `/api`) |
| `VITE_USE_MOCKS` | `true` | `true` usa datos de prueba en el navegador; `false` usa el backend real |
| `VITE_API_TIMEOUT_MS` | `8000` | Tiempo máximo de espera de cada petición, en milisegundos |
| `VITE_DEV_PROXY_TARGET` | — | Solo en desarrollo sin datos de prueba: dirección de Nginx local |

## Ejecución

```bash
npm run dev
```

Abre la URL que aparece en la terminal (por defecto, http://localhost:5173). Con los datos de prueba activos, el botón **Datos de prueba** (abajo a la izquierda) permite entrar como cliente, organizador o portero.

Cuentas de prueba (contraseña `entradas123`):

| Rol | Correo |
|---|---|
| Cliente | `cliente@entradasya.bo` |
| Organizador | `organizador@entradasya.bo` |
| Portero | `portero@entradasya.bo` |

Para ejecutar las pruebas automáticas:

```bash
npm test
```

Para generar y probar la versión de producción:

```bash
npm run build
npm run preview
```

## Gateway Nginx

La configuración y scripts de Nginx para servir `dist/` y enrutar `/api/<servicio>` al backend están incluidos en [nginx/README.md](nginx/README.md).
