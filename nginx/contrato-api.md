# EntradasYA! — Contrato de API para los servicios del backend

**Autor:** equipo web (DevCommit, grupo 1).
**Estado:** v1.2 — alineación funcional de frontend y autenticación; pendiente implementar y verificar en el frontend.

**Precedencia:** la sección 20 fija las reglas corregidas y prevalece sobre ejemplos anteriores. Infraestructura y gateway quedan fuera de esta revisión; sus secciones históricas no constituyen decisiones para la etapa actual.
**Para:** equipos de auth, events, orders, payments, tickets, notifications y checkin.

Este documento describe **exactamente** qué espera la aplicación web de cada servicio: rutas, cuerpos JSON, códigos HTTP, errores y reglas de negocio. La web ya está construida contra este contrato y hoy funciona con una API simulada que lo cumple al pie de la letra. Si su servicio lo implementa tal cual, la conexión es inmediata. Si necesitan cambiar algo (un nombre de campo, una ruta), avísennos: lo adaptamos en un único archivo del lado web.

---

## Índice

1. [Resumen rápido: qué endpoints consume la web](#1-resumen-rápido-qué-endpoints-consume-la-web)
2. [Convenciones generales](#2-convenciones-generales)
3. [Autenticación y JWT](#3-autenticación-y-jwt)
4. [Formato de errores](#4-formato-de-errores)
5. [Nginx: enrutamiento](#5-nginx-enrutamiento)
6. [Servicio auth](#6-servicio-auth)
7. [Servicio events](#7-servicio-events)
8. [Servicio orders](#8-servicio-orders)
9. [Servicio payments](#9-servicio-payments-interno)
10. [Servicio tickets](#10-servicio-tickets)
11. [Servicio notifications](#11-servicio-notifications-interno)
12. [Servicio checkin](#12-servicio-checkin)
13. [Flujos completos de punta a punta](#13-flujos-completos-de-punta-a-punta)
14. [Endpoints internos sugeridos (servicio a servicio)](#14-endpoints-internos-sugeridos-servicio-a-servicio)
15. [Requisitos comunes a todos los servicios](#15-requisitos-comunes-a-todos-los-servicios)
16. [Datos de prueba recomendados](#16-datos-de-prueba-recomendados)
17. [Checklist de pruebas con curl](#17-checklist-de-pruebas-con-curl)
18. [Puntos abiertos para acordar](#18-puntos-abiertos-para-acordar)
19. [Referencia de tipos (TypeScript)](#19-referencia-de-tipos-typescript)

---

## 1. Resumen rápido: qué endpoints consume la web

La web llama **solo** a estos endpoints, siempre a través de Nginx con el prefijo `/api`. La columna “Ruta en el servicio” es la que debe implementar cada equipo, suponiendo que Nginx quita el prefijo `/api` (ver §5).

| # | Servicio | Método | Ruta pública (web → Nginx) | Ruta en el servicio | Auth | Rol |
|---|---|---|---|---|---|---|
| 1 | auth | `POST` | `/api/auth/register` | `/auth/register` | No | — |
| 2 | auth | `POST` | `/api/auth/login` | `/auth/login` | No | — |
| 3 | events | `GET` | `/api/events` | `/events` | No | — |
| 4 | events | `GET` | `/api/events/mine` | `/events/mine` | Sí | organizer |
| 5 | events | `GET` | `/api/events/{id}` | `/events/{id}` | Opcional | — |
| 6 | events | `POST` | `/api/events` | `/events` | Sí | organizer |
| 7 | events | `PUT` | `/api/events/{id}` | `/events/{id}` | Sí | organizer (dueño) |
| 8 | events | `PATCH` | `/api/events/{id}/status` | `/events/{id}/status` | Sí | organizer (dueño) |
| 9 | orders | `POST` | `/api/orders` | `/orders` | Sí | customer |
| 10 | orders | `GET` | `/api/orders/mine` | `/orders/mine` | Sí | cualquiera (sus órdenes) |
| 11 | orders | `GET` | `/api/orders/{id}` | `/orders/{id}` | Sí | dueño de la orden |
| 12 | orders | `GET` | `/api/orders/stats` | `/orders/stats` | Sí | organizer |
| 13 | orders | `GET` | `/api/orders/stats?eventId={id}` | `/orders/stats?eventId={id}` | Sí | organizer (dueño) |
| 14 | tickets | `GET` | `/api/tickets/mine` | `/tickets/mine` | Sí | dueño |
| 15 | tickets | `GET` | `/api/tickets/{id}` | `/tickets/{id}` | Sí | dueño |
| 16 | tickets | `GET` | `/api/tickets/{id}/pdf` | `/tickets/{id}/pdf` | Sí | dueño |
| 17 | checkin | `POST` | `/api/checkin` | `/checkin` | Sí | doorman |
| 18 | checkin | `GET` | `/api/checkin/events/{id}/stats` | `/checkin/events/{id}/stats` | Sí | doorman u organizer |

**payments** y **notifications** no se exponen a la web ni a Internet: solo los llama `orders` (ver §9 y §11).

---

## 2. Convenciones generales

| Tema | Convención |
|---|---|
| Formato | JSON en cuerpos y respuestas (`Content-Type: application/json; charset=utf-8`). La única excepción es el PDF de una entrada. |
| Nombres de campos | `camelCase` y en inglés (`eventId`, `createdAt`, `ticketIds`). |
| Valores de enums | Minúsculas y en inglés, con `snake_case` si llevan varias palabras (`published`, `payment_declined`, `already_used`). La web los traduce al español. |
| IDs | `string` (UUID, ObjectId o lo que usen; la web no los interpreta). Ejemplos de este documento: `e-tormenta-andina`, `o-1001`, `t-5001`. |
| Fechas | ISO 8601 con zona horaria, preferiblemente en UTC: `"2026-11-30T00:30:00.000Z"`. La web las muestra en hora local (Bolivia, UTC−4). |
| Dinero | `number` en **bolivianos (Bs)**, sin símbolo y con hasta 2 decimales (`150`, `260.5`). No se usan centavos enteros. |
| Cantidades | `number` entero. |
| Nulos | Los campos opcionales se envían como `null`, no se omiten (por ejemplo, `imageUrl: null` o `usedAt: null`). |
| Listas vacías | `[]` con `200`, nunca `404`. |
| Paginación | No hay en v1: las listas se devuelven completas. |
| Idioma de los mensajes | Los `message` de error van **en español** y se muestran tal cual al usuario (ver §4). |
| Tiempo de espera | La web cancela cualquier petición que tarde más de **8 segundos** (configurable). `POST /orders` debe responder antes de ese límite. |

---

## 3. Autenticación y JWT

### 3.1 Emisión

`auth` emite un **JWT** al registrar o al iniciar sesión. Los demás servicios lo **validan por su cuenta** (verifican la firma y la expiración con el secreto compartido), **sin llamar a auth** en cada petición.

### 3.2 Claims obligatorios del payload

| Claim | Tipo | Ejemplo | Uso en la web |
|---|---|---|---|
| `sub` | string | `"u-cli-1"` | ID del usuario |
| `name` | string | `"Camila Rojas"` | Nombre en el encabezado y en las entradas |
| `email` | string | `"cliente@entradasya.bo"` | Menú de usuario |
| `role` | `"customer"` \| `"organizer"` \| `"doorman"` | `"customer"` | Qué vistas puede abrir |
| `exp` | number (segundos desde epoch) | `1795000000` | La web cierra la sesión cuando vence |
| `iat` | number | `1794971200` | Opcional |

Ejemplo de payload decodificado:

```json
{
  "sub": "u-cli-1",
  "name": "Camila Rojas",
  "email": "cliente@entradasya.bo",
  "role": "customer",
  "iat": 1794971200,
  "exp": 1795000000
}
```

### 3.3 Algoritmo y secreto (propuesta)

- Algoritmo **HS256** con un secreto compartido en la variable de entorno `JWT_SECRET`, la misma en todos los servicios que validan.
- Duración recomendada: **8 horas**.
- La web **no verifica la firma**; solo lee los claims para saber el nombre y el rol y si el token venció. La seguridad depende de que cada servicio valide.

### 3.4 Cómo lo envía la web

En cada petición autenticada:

```
Authorization: Bearer <token>
```

### 3.5 Respuestas de autorización esperadas

| Situación | HTTP | `error.code` |
|---|---|---|
| Falta el header, el token es inválido o el token venció | `401` | `unauthorized` |
| El token es válido pero el rol no corresponde | `403` | `forbidden` |
| El recurso existe pero es de otro usuario | `404` (preferido, para no revelar que existe) o `403` | `not_found` / `forbidden` |

> Cuando la web recibe un **401** en una petición con token, borra la sesión y lleva al usuario a “Ingresar”. Por eso **no** usen 401 para “sin permiso”: para eso es 403.

### 3.6 Roles

| Valor | Quién es | Qué puede hacer |
|---|---|---|
| `customer` | Cliente | Comprar, ver sus compras y descargar sus entradas |
| `organizer` | Organizador | Crear, editar, publicar y cancelar sus eventos, y ver sus ventas e ingresos |
| `doorman` | Portero | Validar entradas en la puerta y ver los ingresos del evento |

---

## 4. Formato de errores

**Todos** los servicios devuelven los errores con esta forma:

```json
{
  "error": {
    "code": "email_taken",
    "message": "Ya existe una cuenta con ese correo. Ingresa con tu contraseña."
  }
}
```

- `code`: identificador estable en `snake_case`. La web puede reaccionar a él.
- `message`: texto **en español** y **listo para mostrar** al usuario. Debe decir qué pasó y cómo resolverlo, sin disculpas. Ejemplo bueno: “La contraseña debe tener al menos 8 caracteres.” Ejemplo malo: “Error 400”.

Si una respuesta de error no trae este JSON (por ejemplo, un 502 de Nginx), la web muestra un mensaje genérico según el código HTTP.

### Catálogo de códigos usados

| HTTP | `code` | Servicio | Cuándo |
|---|---|---|---|
| 400 | `invalid_request` | todos | Cuerpo malformado o faltan campos |
| 400 | `weak_password` | auth | Contraseña de menos de 8 caracteres |
| 400 | `invalid_event` | events | Datos del evento inválidos (ver validaciones en §7.6) |
| 400 | `invalid_quantity` | orders | La cantidad no es un entero entre 1 y 6 |
| 401 | `invalid_credentials` | auth | Correo o contraseña incorrectos |
| 401 | `unauthorized` | todos | Token ausente, inválido o vencido |
| 403 | `forbidden` | todos | Rol incorrecto o recurso ajeno |
| 404 | `not_found` | todos | El recurso no existe (o no es visible para quien pregunta) |
| 409 | `email_taken` | auth | Ya existe una cuenta con ese correo |
| 409 | `capacity_below_sold` | events | Se intentó bajar el cupo de un sector por debajo de lo ya vendido |
| 409 | `sector_has_sales` | events | Se intentó eliminar un sector que ya tiene ventas |
| 409 | `event_cancelled` | events | Se intentó cambiar el estado de un evento cancelado |
| 500 | `internal_error` | todos | Error inesperado (el `message` debe ser genérico) |
| 503 | `service_unavailable` | todos | Una dependencia no responde (base de datos u otro servicio) |

> **Importante:** en `POST /orders`, “agotado” y “pago rechazado” **no** son errores HTTP. Son resultados de negocio y se devuelven como una orden con `status: "rejected"` y código **201** (ver §8.3). Lo mismo pasa con un ingreso rechazado en `POST /checkin`, que responde **200** con `result: "rejected"` (ver §12.2).

---

## 5. Nginx: enrutamiento — referencia histórica, fuera de revisión

Nginx es la única puerta de entrada. Sirve la web (archivos estáticos de `dist/`) y reenvía cada prefijo de `/api` a su servicio. **payments** y **notifications** no se publican.

Puertos propuestos (cada equipo puede elegir otro y avisar):

| Servicio | Puerto local propuesto |
|---|---|
| auth | 4001 |
| events | 4002 |
| orders | 4003 |
| payments (interno) | 4004 |
| tickets | 4005 |
| notifications (interno) | 4006 |
| checkin | 4007 |

Configuración de referencia. Quita el prefijo `/api` antes de reenviar, así cada servicio implementa rutas como `/events/{id}`:

```nginx
server {
    listen 80;
    server_name _;

    # Aplicación web (SPA): cualquier ruta desconocida vuelve a index.html
    root /var/www/entradasya/dist;
    location / {
        try_files $uri /index.html;
    }

    # Tamaño máximo del cuerpo (las imágenes de eventos pueden llegar como data URL)
    client_max_body_size 5m;

    # API: se quita /api y se reenvía al servicio
    location /api/auth/     { rewrite ^/api/(.*)$ /$1 break; proxy_pass http://127.0.0.1:4001; }
    location /api/events    { rewrite ^/api/(.*)$ /$1 break; proxy_pass http://127.0.0.1:4002; }
    location /api/orders    { rewrite ^/api/(.*)$ /$1 break; proxy_pass http://127.0.0.1:4003; }
    location /api/tickets   { rewrite ^/api/(.*)$ /$1 break; proxy_pass http://127.0.0.1:4005; }
    location /api/checkin   { rewrite ^/api/(.*)$ /$1 break; proxy_pass http://127.0.0.1:4007; }

    # Encabezados comunes para todos los proxys
    proxy_set_header Host              $host;
    proxy_set_header X-Real-IP         $remote_addr;
    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
    proxy_set_header Authorization     $http_authorization;
    proxy_read_timeout 15s;
}
```

Notas:
- `location /api/events` va **sin barra final** para que también coincida `/api/events?status=published` (la lista) y no solo `/api/events/...`. Lo mismo para orders, tickets y checkin.
- Como la web y la API comparten origen (el mismo host de Nginx), **no hace falta CORS**. Si algún equipo prueba la web desde otro origen, puede habilitar CORS en desarrollo para `http://localhost:5173`.
- En desarrollo, la web (Vite, puerto 5173) reenvía `/api` a la dirección de Nginx indicada en `VITE_DEV_PROXY_TARGET`.

---

## 6. Servicio auth

**Responsabilidad:** usuarios, contraseñas cifradas, roles y emisión del JWT.
**Datos propios:** usuarios (id, nombre, correo, hash de la contraseña, rol, fecha de creación).
**Llama a:** nadie. Opcionalmente, a `notifications` para el correo de bienvenida.

### 6.1 `POST /auth/register`: crear cuenta

**Auth:** no.

Cuerpo:

```json
{
  "name": "Camila Rojas",
  "email": "cliente@entradasya.bo",
  "password": "entradas123",
  "role": "customer"
}
```

| Campo | Tipo | Reglas |
|---|---|---|
| `name` | string | Obligatorio, de 2 a 80 caracteres después de quitar los espacios de los extremos |
| `email` | string | Obligatorio, con formato válido. **Guardar en minúsculas** y comparar sin distinguir mayúsculas |
| `password` | string | Obligatoria, con un **mínimo de 8 caracteres** |
| `role` | `"customer"` | Opcional; si se omite se asigna customer. Otros roles válidos devuelven 403 forbidden; valores desconocidos, 400 invalid_request. No mostrar selector de rol |

**Respuesta `201 Created`:** igual a la de login (la cuenta queda con la sesión iniciada).

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1LWNsaS0xIiwibmFtZSI6IkNhbWlsYSBSb2phcyIsImVtYWlsIjoiY2xpZW50ZUBlbnRyYWRhc3lhLmJvIiwicm9sZSI6ImN1c3RvbWVyIiwiZXhwIjoxNzk1MDAwMDAwfQ.firma",
  "user": {
    "id": "u-cli-1",
    "name": "Camila Rojas",
    "email": "cliente@entradasya.bo",
    "role": "customer"
  }
}
```

Errores:

| HTTP | `code` | `message` sugerido |
|---|---|---|
| 400 | `invalid_request` | “Completa tu nombre, correo y contraseña.” |
| 400 | `weak_password` | “La contraseña debe tener al menos 8 caracteres.” |
| 409 | `email_taken` | “Ya existe una cuenta con ese correo. Ingresa con tu contraseña.” |

### 6.2 `POST /auth/login`: ingresar

**Auth:** no.

```json
{ "email": "cliente@entradasya.bo", "password": "entradas123" }
```

**Respuesta `200 OK`:** la misma forma que en el registro (`token` + `user`).

Errores:

| HTTP | `code` | `message` sugerido |
|---|---|---|
| 401 | `invalid_credentials` | “El correo o la contraseña no coinciden. Revisa los datos e intenta de nuevo.” |

> No distingan entre “el correo no existe” y “la contraseña es incorrecta”: es el mismo mensaje por seguridad.

### 6.3 Reglas

- Las contraseñas se guardan **cifradas con hash**, nunca en texto plano. Se recomienda **bcrypt** (costo 10) o argon2. MD5 o SHA sin sal no son seguros para contraseñas.
- `user.id` debe ser igual a `sub` en el token.
- La web no usa un endpoint `/auth/me`: lee el usuario desde la respuesta del login y del token. Si lo agregan, no rompe nada.

---

## 7. Servicio events

**Responsabilidad:** catálogo de eventos, sectores, precios, cupos y estados. Reserva y libera cupos a pedido de `orders`.
**Datos propios:** eventos, sectores y cupos disponibles.
**Llama a:** nadie (solo responde).

### 7.1 Modelo `EventItem` (lo que devuelve la API)

```json
{
  "id": "e-tormenta-andina",
  "organizerId": "u-org-1",
  "name": "Tormenta Andina en vivo",
  "description": "La banda que mezcla charango eléctrico con sintetizadores vuelve al Teatro al Aire Libre con su gira «Granizo». Dos horas de show, invitados sorpresa y el estreno de cuatro canciones nuevas. Apertura de puertas 18:30.",
  "category": "concert",
  "date": "2026-12-01T00:30:00.000Z",
  "venue": "Teatro al Aire Libre Jaime Laredo",
  "city": "La Paz",
  "imageUrl": null,
  "status": "published",
  "featured": true,
  "sectors": [
    { "id": "s-ta-gen",  "name": "General",     "price": 150, "capacity": 2500, "available": 640 },
    { "id": "s-ta-pref", "name": "Preferencia", "price": 260, "capacity": 1000, "available": 210 },
    { "id": "s-ta-vip",  "name": "VIP",         "price": 480, "capacity": 250,  "available": 18 }
  ],
  "createdAt": "2026-10-16T00:30:00.000Z"
}
```

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | string | Identificador del evento |
| `organizerId` | string | `sub` del organizador que lo creó (se toma del token, no del cuerpo) |
| `name` | string | Nombre visible |
| `description` | string | Texto libre (puede ser `""`) |
| `category` | `"concert"` \| `"sports"` \| `"theater"` \| `"fair"` \| `"talk"` | Categoría, usada en filtros y en el diseño del cartel |
| `date` | string ISO | Fecha y hora de inicio |
| `venue` | string | Lugar (por ejemplo, “Estadio Hernando Siles”) |
| `city` | string | Ciudad. Valores que usa la web: `"La Paz"`, `"Santa Cruz"`, `"Cochabamba"` y `"Sucre"` |
| `imageUrl` | string \| null | URL de la imagen. Si es `null`, la web dibuja un cartel tipográfico (ver §18) |
| `status` | `"draft"` \| `"published"` \| `"cancelled"` | Estado del evento |
| `featured` | boolean | Si es `true`, la web lo destaca en la portada. Si ninguno es destacado, usa el más próximo. Por defecto es `false` |
| `sectors` | `Sector[]` | Al menos uno |
| `createdAt` | string ISO | Fecha de creación |

`Sector`:

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | string | Identificador del sector (único al menos dentro del evento) |
| `name` | string | “General”, “Preferencia”, “VIP”, “Curva Sur”, “Platea”… |
| `price` | number | Precio por entrada en Bs (≥ 0) |
| `capacity` | integer | Cupo total (≥ 1) |
| `available` | integer | Cupo que queda (0 ≤ `available` ≤ `capacity`). `capacity − available` representa cupos ocupados (reservados o vendidos), **no ventas confirmadas**. Para ventas, usar las estadísticas de orders. |

> `available` debe reflejar las reservas en curso: cuando `orders` reserva cupos, `available` baja de inmediato; si el pago se rechaza y se liberan, vuelve a subir.

### 7.2 `GET /events`: cartelera pública

**Auth:** no.

Parámetros de consulta (todos opcionales):

| Parámetro | Ejemplo | Comportamiento |
|---|---|---|
| `status` | `published` | La web **siempre** envía `published`. El servicio puede ignorarlo y filtrar igual |
| `q` | `tormenta` | Búsqueda de texto en `name`, `venue` y `city`, sin distinguir mayúsculas **ni tildes** (“cumbia” encuentra “Cumbia”, “espiritus” encuentra “espíritus”) |
| `category` | `concert` | Igualdad exacta |
| `city` | `Santa Cruz` | Igualdad exacta |

Reglas:
- Solo devuelve eventos con `status = "published"`.
- Solo devuelve eventos **futuros**. Para que un evento siga visible mientras ocurre, se incluyen los que empezaron hasta **6 horas antes** de ahora (`date >= now − 6h`).
- Orden: por `date`, de la más próxima a la más lejana.
- Los eventos agotados (todos los sectores con `available = 0`) **sí** se devuelven: la web les pone la etiqueta “Agotado”.

**Respuesta `200 OK`:** `EventItem[]` (puede ser `[]`).

Ejemplo:

```
GET /events?status=published&category=concert&city=La%20Paz&q=jazz
```

### 7.3 `GET /events/mine`: eventos del organizador

**Auth:** sí, rol `organizer`.

- Devuelve **todos** los eventos cuyo `organizerId` es el `sub` del token, en **cualquier estado** (borradores, publicados, cancelados y pasados).
- Orden: por `date` ascendente.

**Respuesta `200 OK`:** `EventItem[]`.
**Errores:** `401 unauthorized` y `403 forbidden` (si el rol no es organizer).

> **Orden de las rutas:** registren `/events/mine` **antes** que `/events/{id}` para que “mine” no se tome como un ID.

### 7.4 `GET /events/{id}`: detalle

**Auth:** opcional.

- Si el evento es `published` o `cancelled`, lo devuelve a cualquiera.
- Si es `draft`, solo lo devuelve si el token es del organizador dueño. Para cualquier otro, responde `404 not_found`, como si no existiera.

**Respuesta `200 OK`:** `EventItem`.
**Errores:** `404 not_found`, con el mensaje “No encontramos el evento.”

### 7.5 `POST /events`: crear evento

**Auth:** sí, rol `organizer`.

Cuerpo (`EventInput`):

```json
{
  "name": "Festival Altiplano Rock",
  "description": "Doce bandas, dos escenarios y un día entero de rock nacional.",
  "category": "concert",
  "date": "2027-01-16T18:00:00.000Z",
  "venue": "Estadio Hernando Siles, explanada",
  "city": "La Paz",
  "imageUrl": null,
  "status": "draft",
  "sectors": [
    { "name": "General", "price": 180, "capacity": 6000 },
    { "name": "VIP", "price": 400, "capacity": 800 }
  ]
}
```

- `organizerId` se toma del token (`sub`); no viene en el cuerpo.
- `status` puede ser `"draft"` (el botón “Guardar borrador”) o `"published"` (el botón “Publicar evento”).
- Cada sector nuevo empieza con `available = capacity`.
- `featured` empieza en `false`.
- `id`, `createdAt` y los `id` de los sectores los genera el servicio.

**Respuesta `201 Created`:** el `EventItem` creado, completo.
**Errores:** `400 invalid_event` (con un mensaje que diga qué corregir), `401` y `403`.

### 7.6 Validaciones de `EventInput` (crear y editar)

| Regla | `message` sugerido |
|---|---|
| `name` no vacío | “El evento necesita un nombre.” |
| `venue` y `city` no vacíos | “Indica el lugar y la ciudad del evento.” |
| `date` es una fecha ISO válida | “La fecha del evento no es válida.” |
| `sectors` tiene al menos 1 elemento | “Agrega al menos un sector con precio y cupo.” |
| Cada sector tiene `name` no vacío, `price ≥ 0` y `capacity ≥ 1` entero | “Cada sector necesita nombre, un precio válido y un cupo de al menos 1.” |
| `category` es uno de los 5 valores | “Elige una categoría válida.” |

La web ya valida todo esto antes de enviar, pero el servicio debe validarlo igual.

### 7.7 `PUT /events/{id}`: editar evento

**Auth:** sí, rol `organizer` y **dueño** del evento.

- El cuerpo es el mismo `EventInput` completo (reemplazo total de los campos editables).
- **Sectores:**
  - si un sector trae `id`, es uno existente: se actualizan su nombre, precio y cupo, y se **conserva lo vendido**: `available = capacity_nueva − vendidas`;
  - si no trae `id`, es un sector nuevo: `available = capacity`;
  - si un sector existente no viene en la lista, se elimina, **salvo que tenga ventas**: en ese caso, `409 sector_has_sales`.
- Si `capacity_nueva < vendidas` en algún sector: `409 capacity_below_sold`, con el mensaje “El sector VIP ya vendió 232 entradas; el cupo no puede ser menor.”

**Respuesta `200 OK`:** el `EventItem` actualizado.
**Errores:** `400 invalid_event`, `401`, `403` (no es el dueño), `404` y `409` (los casos anteriores).

Ejemplo de cuerpo al editar:

```json
{
  "name": "Tormenta Andina en vivo",
  "description": "…",
  "category": "concert",
  "date": "2026-12-01T00:30:00.000Z",
  "venue": "Teatro al Aire Libre Jaime Laredo",
  "city": "La Paz",
  "imageUrl": null,
  "status": "published",
  "sectors": [
    { "id": "s-ta-gen",  "name": "General",     "price": 150, "capacity": 2500 },
    { "id": "s-ta-pref", "name": "Preferencia", "price": 260, "capacity": 1000 },
    { "id": "s-ta-vip",  "name": "VIP",         "price": 480, "capacity": 300 },
    { "name": "Palco", "price": 900, "capacity": 20 }
  ]
}
```

### 7.8 `PATCH /events/{id}/status`: cambiar el estado

**Auth:** sí, rol `organizer` y **dueño**.

```json
{ "status": "published" }
```

Transiciones que usa la web:

| De | A | Botón en la web |
|---|---|---|
| `draft` | `published` | “Publicar” |
| `published` | `cancelled` | “Cancelar evento” (con confirmación) |
| `draft` | `cancelled` | “Cancelar evento” |

Reglas:
- Un evento `cancelled` **no se puede volver a publicar**: `409 event_cancelled`, con el mensaje “Un evento cancelado no se puede volver a publicar. Crea uno nuevo.”
- Al cancelar, el evento deja de aparecer en la cartelera y no acepta nuevas compras. Lo que pasa con las entradas ya vendidas (reembolso, anulación) queda fuera de v1 (ver §18).

**Respuesta `200 OK`:** el `EventItem` actualizado.

### 7.9 Reserva y liberación de cupos (para orders)

No los consume la web, pero son esenciales para la regla “nunca se vende más que el cupo”. Están descritos en §14.1.

---

## 8. Servicio orders

**Responsabilidad:** recibir la compra, coordinar en orden a events → payments → tickets → notifications, guardar el estado de la orden y ofrecer el historial y las estadísticas de ventas.
**Datos propios:** órdenes y su estado.
**Llama a:** events, payments, tickets y notifications.

### 8.1 Modelo `Order`

```json
{
  "id": "o-1002",
  "userId": "u-cli-1",
  "eventId": "e-tormenta-andina",
  "eventName": "Tormenta Andina en vivo",
  "eventDate": "2026-12-01T00:30:00.000Z",
  "venue": "Teatro al Aire Libre Jaime Laredo",
  "city": "La Paz",
  "sectorId": "s-ta-pref",
  "sectorName": "Preferencia",
  "quantity": 3,
  "unitPrice": 260,
  "total": 780,
  "status": "paid",
  "paymentStatus": "approved",
  "ticketIssuanceStatus": "issued",
  "processingStatus": "completed",
  "rejectionReason": null,
  "cardLast4": "8811",
  "emailSent": true,
  "ticketIds": ["t-5003", "t-5004", "t-5005"],
  "createdAt": "2026-11-14T01:00:00.000Z"
}
```

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | string | Identificador de la orden |
| `userId` | string | `sub` del cliente |
| `eventId`, `eventName`, `eventDate`, `venue`, `city` | — | **Copia** de los datos del evento al momento de la compra, para mostrar el historial sin consultar a events |
| `sectorId`, `sectorName` | string | Sector comprado (copia) |
| `quantity` | integer | Cantidad de entradas, de 1 a 6 |
| `unitPrice` | number | Precio del sector al momento de la compra |
| `total` | number | `unitPrice × quantity` |
| `status` | `"pending"` \| `"paid"` \| `"rejected"` \| `"cancelled"` | Estado |
| `rejectionReason` | `"sold_out"` \| `"payment_declined"` \| null | Motivo si `status = "rejected"`; si no, `null` |
| `cardLast4` | string | Últimos 4 dígitos de la tarjeta. **Nunca** se guarda ni se devuelve el número completo ni el CVC |
| `emailSent` | boolean | `false` si notifications falló o no respondió. La compra sigue siendo válida |
| `ticketIds` | string[] | IDs de las entradas emitidas (vacío si no está pagada) |
| `createdAt` | string ISO | Fecha de la compra |

**Estados:**

| Estado | Significado |
|---|---|
| `pending` | Recién creada, mientras se procesa. La web casi nunca lo ve, porque `POST /orders` responde con el estado final |
| `paid` | Pago aprobado; consultar `ticketIssuanceStatus` para saber si las entradas están listas |
| `rejected` | No se completó. Ver `rejectionReason` |
| `cancelled` | Anulada después (por ejemplo, por la cancelación del evento). No se usa en el flujo de v1 |

### 8.2 `POST /orders`: comprar

**Auth:** sí, rol `customer`. Header obligatorio `Idempotency-Key` (ver §21).

Cuerpo (`CreateOrderInput`):

```json
{
  "eventId": "e-tormenta-andina",
  "sectorId": "s-ta-pref",
  "quantity": 3,
  "card": {
    "number": "4242424242424242",
    "holder": "Camila Rojas",
    "expiry": "08/28",
    "cvc": "123"
  }
}
```

| Campo | Tipo | Formato que envía la web |
|---|---|---|
| `eventId` | string | ID del evento |
| `sectorId` | string | ID del sector |
| `quantity` | integer | De 1 a 6 |
| `card.number` | string | **Solo dígitos**, sin espacios, de 13 a 19 caracteres |
| `card.holder` | string | Nombre como aparece en la tarjeta |
| `card.expiry` | string | `"MM/AA"` (por ejemplo, `"08/28"`) |
| `card.cvc` | string | 3 o 4 dígitos |

### 8.3 Orquestación (lo que debe hacer orders, en este orden)

```
1. Validar: token de customer, 1 ≤ quantity ≤ 6, evento publicado, sector existente.
2. Crear la orden con status = "pending" y guardarla.
3. events   → reservar `quantity` cupos del sector.
     • Si no hay cupo suficiente: status = "rejected", rejectionReason = "sold_out". FIN.
4. payments → cobrar `total` para esta orden (con idempotencia por orderId).
     • Si se rechaza: events → liberar los cupos reservados;
                      status = "rejected", rejectionReason = "payment_declined". FIN.
     • Si se aprueba: status = "paid".
5. tickets  → emitir `quantity` entradas (una por asiento) para la orden. Guardar los ticketIds.
6. notifications → enviar el correo de confirmación.
     • Si falla, da timeout o el servicio está apagado: emailSent = false.
       LA COMPRA SIGUE SIENDO VÁLIDA (status sigue en "paid").
     • Si funciona: emailSent = true.
7. Responder 201 con la orden en su estado final.
```

**Respuesta:** `201 Created` para una orden nueva, incluso rechazada por negocio; `200` al recuperar una solicitud idempotente ya terminada y `202` si sigue procesándose. Fallos técnicos tras crear la orden se representan como recuperación pendiente, no como pago rechazado (ver §20). La web decide qué mostrar según `status` y `rejectionReason`:

| Resultado | `status` | `rejectionReason` | `emailSent` | Lo que muestra la web |
|---|---|---|---|---|
| Compra exitosa | `paid` | `null` | `true` | “Pago confirmado” y enlace a Mis entradas |
| Exitosa sin correo | `paid` | `null` | `false` | “Pago confirmado” y aviso: “No pudimos enviarte el correo, pero tu compra es válida” |
| Sin cupo | `rejected` | `sold_out` | `false` | “Agotado” |
| Pago rechazado | `rejected` | `payment_declined` | `false` | “El pago fue rechazado. Las entradas se liberaron.” y “Intentar con otra tarjeta” |

Ejemplo de respuesta con el pago rechazado:

```json
{
  "id": "o-1003",
  "userId": "u-cli-1",
  "eventId": "e-clasico-illimani",
  "eventName": "Clásico paceño: Illimani FC vs. Deportivo Andino",
  "eventDate": "2026-11-23T20:00:00.000Z",
  "venue": "Estadio Hernando Siles",
  "city": "La Paz",
  "sectorId": "s-ci-butaca",
  "sectorName": "Butaca",
  "quantity": 2,
  "unitPrice": 250,
  "total": 500,
  "status": "rejected",
  "paymentStatus": "declined",
  "ticketIssuanceStatus": "not_started",
  "processingStatus": "completed",
  "rejectionReason": "payment_declined",
  "cardLast4": "0000",
  "emailSent": false,
  "ticketIds": [],
  "createdAt": "2026-11-16T01:00:00.000Z"
}
```

Errores HTTP (antes de crear la orden):

| HTTP | `code` | `message` sugerido |
|---|---|---|
| 400 | `invalid_quantity` | “Puedes comprar entre 1 y 6 entradas por compra.” |
| 400 | `invalid_request` | “Revisa los datos de la tarjeta.” |
| 401 | `unauthorized` | — |
| 403 | `forbidden` | “Solo las cuentas de cliente pueden comprar entradas.” |
| 404 | `not_found` | “No encontramos el evento o ya no está a la venta.” (si no existe, no está publicado o ya pasó) |

**Tiempos:** la web espera hasta **8 s**. Pongan un timeout por llamada interna de 2 a 3 s como máximo, y en notifications 2 s, porque si tarda la compra igual se da por válida.

### 8.4 `GET /orders/mine`: historial del cliente

**Auth:** sí.

- Devuelve las órdenes cuyo `userId` es el `sub` del token, **en todos los estados**.
- Orden: `createdAt` descendente (la más reciente primero).

**Respuesta `200 OK`:** `Order[]`.

### 8.5 `GET /orders/{id}`: detalle de una orden

**Auth:** sí; solo el dueño.

**Respuesta `200 OK`:** `Order`, incluso si sigue pendiente; consultar processingStatus. GET nunca reejecuta la compra.
**Errores:** `404 not_found` si no existe o es de otro usuario (“No encontramos la compra.”).

> La web lo usa para la pantalla de resultado (`/compras/{id}`) cuando el usuario recarga la página.

### 8.6 `GET /orders/stats`: ventas de todos los eventos del organizador

**Auth:** sí, rol `organizer`.

Devuelve un `SalesStats` por **cada evento del organizador** (todos los estados), ordenados por la fecha del evento.

**Respuesta `200 OK`:** `SalesStats[]`.

### 8.7 `GET /orders/stats?eventId={id}`: ventas de un evento

**Auth:** sí, rol `organizer` y dueño del evento.

**Respuesta `200 OK`:** un `SalesStats`.
**Errores:** `404 not_found` si el evento no existe o no es suyo.

### 8.8 Modelo `SalesStats`

```json
{
  "eventId": "e-tormenta-andina",
  "eventName": "Tormenta Andina en vivo",
  "eventDate": "2026-12-01T00:30:00.000Z",
  "status": "published",
  "ticketsSold": 2882,
  "capacity": 3750,
  "revenue": 595760,
  "bySector": [
    { "sectorId": "s-ta-gen",  "sectorName": "General",     "price": 150, "sold": 1860, "capacity": 2500, "revenue": 279000 },
    { "sectorId": "s-ta-pref", "sectorName": "Preferencia", "price": 260, "sold": 790,  "capacity": 1000, "revenue": 205400 },
    { "sectorId": "s-ta-vip",  "sectorName": "VIP",         "price": 480, "sold": 232,  "capacity": 250,  "revenue": 111360 }
  ],
  "byDay": [
    { "date": "2026-11-05", "sold": 128 },
    { "date": "2026-11-06", "sold": 97 },
    { "date": "2026-11-07", "sold": 176 },
    { "date": "2026-11-18", "sold": 289 }
  ]
}
```

| Campo | Cómo se calcula |
|---|---|
| `ticketsSold` | Suma de entradas de las órdenes `paid` del evento |
| `capacity` | Suma de `capacity` de los sectores (dato de events) |
| `revenue` | Suma de `total` de las órdenes `paid` del evento, en Bs |
| `bySector[].sold` / `revenue` | Lo mismo, agrupado por sector |
| `bySector[].capacity` / `price` | Dato actual del sector en events |
| `status`, `eventName`, `eventDate` | Dato actual del evento en events |
| `byDay` | Entradas vendidas por día durante los **últimos 14 días**, terminando hoy (o en la fecha del evento si ya pasó). Siempre 14 elementos, en orden cronológico, con `sold: 0` en los días sin ventas. `date` en formato `YYYY-MM-DD` (hora de Bolivia) |

> **Dependencia:** orders necesita datos del evento (capacidad, estado, nombre). Puede pedirlos a events por HTTP (`GET /events/mine` con el mismo token, o `GET /events/{id}`), o guardar una copia al crear cada orden. Recuerden que **ningún servicio lee la base de otro**.

---

## 9. Servicio payments (interno)

**Responsabilidad:** simular una pasarela de pago. **No hay dinero real.**
**Datos propios:** transacciones (orderId, monto, fecha, resultado, últimos 4 dígitos).
**Lo llama:** solo `orders`. **No** se expone en Nginx y la web nunca lo llama.

Reglas que la web da por hechas:

1. **Regla fija de rechazo:** una tarjeta cuyo número **termina en `0000`** se rechaza siempre; cualquier otra se aprueba. La web muestra esta pista en el modo de prueba.
2. **Idempotencia:** no cobrar dos veces la misma orden. Si llega otra solicitud con el mismo `orderId`, se devuelve el resultado de la transacción original sin crear otra.
3. Se registra **cada** transacción con monto, fecha y resultado.
4. **Nunca** se guarda el número completo de la tarjeta ni el CVC: solo los últimos 4 dígitos.

El endpoint interno sugerido está en §14.2.

---

## 10. Servicio tickets

**Responsabilidad:** emitir las entradas (una por asiento, con un código único), generar un PDF por entrada con un QR, guardarlos y responder si un código es válido.
**Datos propios:** entradas emitidas (base de datos) y archivos PDF (carpeta local del servidor).
**Lo llaman:** orders (emitir), checkin (validar y marcar como usada) y la web (consultar y descargar).

### 10.1 Modelo `Ticket`

```json
{
  "id": "t-5001",
  "code": "EY-JP7K-Q9XD",
  "orderId": "o-1001",
  "userId": "u-cli-1",
  "eventId": "e-jazz-patio",
  "eventName": "Jazz en el patio: Cuarteto Illampu",
  "eventDate": "2026-11-19T00:00:00.000Z",
  "venue": "Casa de la Cultura, patio central",
  "city": "La Paz",
  "sectorName": "Mesa",
  "holderName": "Camila Rojas",
  "status": "valid",
  "usedAt": null,
  "issuedAt": "2026-11-09T01:00:00.000Z"
}
```

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | string | Identificador de la entrada |
| `code` | string | **Código único** que va dentro del QR y se imprime debajo |
| `orderId`, `userId`, `eventId` | string | Relaciones |
| `eventName`, `eventDate`, `venue`, `city`, `sectorName` | — | Copia de los datos para mostrar la entrada sin consultar otros servicios |
| `holderName` | string | Nombre del comprador (titular) |
| `status` | `"valid"` \| `"used"` \| `"cancelled"` | `valid`: sin usar; `used`: ya ingresó; `cancelled`: anulada |
| `usedAt` | string ISO \| null | Fecha y hora del primer ingreso |
| `issuedAt` | string ISO | Fecha de emisión |

### 10.2 Formato del código

- Formato propuesto: **`EY-XXXX-XXXX`**, por ejemplo `EY-JP7K-Q9XD`.
- Caracteres: mayúsculas y dígitos **sin ambiguos** (sin `0`, `O`, `1`, `I`): `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`. Así el portero lo puede escribir a mano sin confundirse.
- Debe ser **único globalmente** (no solo por evento).
- **Contenido del QR:** exactamente el texto del código (`EY-JP7K-Q9XD`), sin URL ni JSON. El escáner de la web lee el texto y lo envía tal cual a checkin.
- La web normaliza el código a mayúsculas y sin espacios antes de enviarlo.

### 10.3 `GET /tickets/mine`: entradas del cliente

**Auth:** sí.

- Devuelve las entradas cuyo `userId` es el `sub` del token, en todos los estados.
- Orden: `eventDate` ascendente. La web las separa en “Próximas” y “Pasadas”.

**Respuesta `200 OK`:** `Ticket[]`.

### 10.4 `GET /tickets/{id}`: una entrada

**Auth:** sí; solo el dueño.

**Respuesta `200 OK`:** `Ticket`.
**Errores:** `404 not_found` (“No encontramos la entrada.”) si no existe o es de otro usuario.

### 10.5 `GET /tickets/{id}/pdf`: descargar el PDF

**Auth:** sí; solo el dueño. **Importante:** la web descarga el PDF con `fetch` enviando el header `Authorization`, así que el endpoint **sí** debe validar el token (no es un enlace público).

**Respuesta `200 OK`:**

```
Content-Type: application/pdf
Content-Disposition: attachment; filename="entrada-EY-JP7K-Q9XD.pdf"

<bytes del PDF>
```

Contenido mínimo del PDF:
- logo o nombre de EntradasYA!;
- nombre del evento, fecha, hora, lugar y ciudad;
- sector y titular;
- el **QR** con el código, en tamaño legible (mínimo 3 × 3 cm);
- el código en texto debajo del QR;
- el texto “Cada entrada se puede usar una sola vez”.

**Errores:** `401` y `404` (en JSON, con el formato de §4).

> Los PDF se guardan en una carpeta local configurable por variable de entorno (por ejemplo, `TICKETS_PDF_DIR=/var/lib/entradasya/tickets`). Se pueden generar al emitir la entrada o la primera vez que se piden.

### 10.6 Endpoints internos

Para emitir (lo usa orders), validar y marcar como usada (lo usa checkin): ver §14.3.

---

## 11. Servicio notifications (interno)

**Responsabilidad:** enviar los correos del sistema.
**Datos propios:** ninguno (solo deja registro en sus logs).
**Lo llama:** orders (confirmación de compra) y, opcionalmente, auth (bienvenida). No se expone en Nginx.
**Llama a:** el servidor SMTP. En desarrollo es **Mailpit**, que muestra los correos en su interfaz web sin enviarlos de verdad.

Lo que la web espera del correo de confirmación:
- Asunto sugerido: “Tus entradas para {eventName}”.
- Cuerpo:
  - nombre del evento, fecha, lugar, sector, cantidad y total;
  - la lista de códigos;
  - un enlace a **“Mis entradas”** de la web (`{WEB_URL}/mis-entradas`), y por entrada `{WEB_URL}/mis-entradas/{ticketId}`.
- Adjuntar los PDF es opcional; si se adjuntan, se los pide a tickets.
- `WEB_URL` es una variable de entorno (por ejemplo, `http://<ip-del-servidor>`).

**Regla clave:** si notifications está apagado o falla, la compra **no** se cae. orders marca `emailSent: false` y la web le avisa al cliente que sus entradas igual están en “Mis entradas”.

El endpoint interno sugerido está en §14.4.

---

## 12. Servicio checkin

**Responsabilidad:** controlar el ingreso en la puerta. Recibe el código escaneado (o escrito) por el portero, pide a tickets que lo valide, registra el ingreso y rechaza con un motivo claro.
**Datos propios:** ingresos registrados (código, evento, fecha y hora, portero).
**Llama a:** tickets.

### 12.1 `POST /checkin`: validar y registrar un ingreso

**Auth:** sí, rol `doorman`.

```json
{ "code": "EY-JP7K-Q9XD", "eventId": "e-jazz-patio" }
```

- `eventId` es el evento en el que el portero está trabajando (lo eligió en la pantalla anterior).
- Normalizar `code`: quitar los espacios de los extremos y pasar a mayúsculas.

Lógica, en este orden:

```
1. tickets → ¿existe el código?
     No existe o status = "cancelled"     → rejected, reason = "invalid"
2. ¿ticket.eventId == eventId?
     No                                   → rejected, reason = "wrong_event"
3. ¿ticket.status == "used"?
     Sí                                   → rejected, reason = "already_used", firstEntryAt = ticket.usedAt
4. Marcar como usada (de forma atómica) y registrar el ingreso (fecha, hora y nombre del portero del token)
                                          → allowed
```

> **Atómico:** si dos porteros escanean el mismo código al mismo tiempo, solo uno debe obtener `allowed`. Usen una actualización condicional (`UPDATE … SET status='used' WHERE code=? AND status='valid'`) o una restricción única en la tabla de ingresos.

### 12.2 Respuesta `200 OK` (también cuando se rechaza)

El rechazo **no es un error HTTP**: siempre es `200` con `result`. Los errores HTTP quedan para problemas reales (token o servicio caído).

Ingreso permitido:

```json
{
  "result": "allowed",
  "reason": null,
  "code": "EY-JP7K-Q9XD",
  "holderName": "Camila Rojas",
  "sectorName": "Mesa",
  "ticketEventName": "Jazz en el patio: Cuarteto Illampu",
  "firstEntryAt": null,
  "checkedAt": "2026-11-19T00:12:40.000Z"
}
```

Entrada ya utilizada:

```json
{
  "result": "rejected",
  "reason": "already_used",
  "code": "EY-JP5V-2NCX",
  "holderName": "Andrea Vargas",
  "sectorName": "General",
  "ticketEventName": "Jazz en el patio: Cuarteto Illampu",
  "firstEntryAt": "2026-11-19T00:04:10.000Z",
  "checkedAt": "2026-11-19T00:18:02.000Z"
}
```

Entrada de otro evento:

```json
{
  "result": "rejected",
  "reason": "wrong_event",
  "code": "EY-TA4F-8HZC",
  "holderName": "Camila Rojas",
  "sectorName": "Preferencia",
  "ticketEventName": "Tormenta Andina en vivo",
  "firstEntryAt": null,
  "checkedAt": "2026-11-19T00:18:30.000Z"
}
```

Código inválido:

```json
{
  "result": "rejected",
  "reason": "invalid",
  "code": "EY-XXXX-0000",
  "holderName": null,
  "sectorName": null,
  "ticketEventName": null,
  "firstEntryAt": null,
  "checkedAt": "2026-11-19T00:19:01.000Z"
}
```

| Campo | Tipo | Descripción |
|---|---|---|
| `result` | `"allowed"` \| `"rejected"` | Resultado |
| `reason` | `"invalid"` \| `"wrong_event"` \| `"already_used"` \| null | Motivo del rechazo (`null` si se permitió) |
| `code` | string | Código normalizado |
| `holderName`, `sectorName` | string \| null | Datos de la entrada (`null` si el código no existe) |
| `ticketEventName` | string \| null | Evento al que pertenece la entrada. La web lo muestra en `wrong_event` (“Es para «Tormenta Andina en vivo»”) |
| `firstEntryAt` | string ISO \| null | Hora del primer ingreso; **obligatorio** en `already_used` |
| `checkedAt` | string ISO | Momento de esta validación |

Lo que muestra la web:

| `reason` | Pantalla |
|---|---|
| — (`allowed`) | Verde: “Ingreso permitido”, titular y sector |
| `invalid` | Rojo: “Ingreso rechazado: código inválido” |
| `wrong_event` | Rojo: “Entrada de otro evento”, con el nombre del evento correcto |
| `already_used` | Rojo: “Entrada ya utilizada”, con “Primer ingreso: hoy a las 20:14” |

Errores HTTP: `401`, `403` (no es portero) y `503 service_unavailable` si tickets no responde (“No pudimos validar la entrada. Revisa la conexión e intenta de nuevo.”). La web distingue estos errores de un rechazo y ofrece reintentar.

### 12.3 `GET /checkin/events/{id}/stats`: contador e historial

**Auth:** sí, rol `doorman` u `organizer`.

```json
{
  "eventId": "e-jazz-patio",
  "entered": 196,
  "issued": 274,
  "recent": [
    { "code": "EY-JP7K-Q9XD", "holderName": "Camila Rojas", "sectorName": "Mesa", "at": "2026-11-19T00:12:40.000Z", "doormanName": "Diego Mamani" },
    { "code": "EY-JP5V-2NCX", "holderName": "Andrea Vargas", "sectorName": "General", "at": "2026-11-19T00:04:10.000Z", "doormanName": "Diego Mamani" }
  ]
}
```

| Campo | Descripción |
|---|---|
| `entered` | Personas que ingresaron a este evento (ingresos `allowed` registrados) |
| `issued` | Entradas emitidas (válidas y usadas) para este evento: se pide a tickets (§14.3) |
| `recent` | Los **últimos 10** ingresos permitidos, del más reciente al más antiguo |

- La web refresca este endpoint **cada 15 segundos** mientras la pantalla de portería está abierta, y después de cada escaneo.
- El organizador lo usa en la vista de ventas del evento (“Ya ingresaron”).

**Errores:** `401`, `403` y `404` (el evento no existe).

---

## 13. Flujos completos de punta a punta

### 13.1 Compra exitosa

```
Web                Nginx      orders            events         payments      tickets          notifications   Mailpit
 │ POST /api/orders  │           │                  │               │             │                   │            │
 │──────────────────►│──────────►│ crea orden       │               │             │                   │            │
 │                   │           │ (pending)        │               │             │                   │            │
 │                   │           │─ reservar 3 ────►│ available-=3  │             │                   │            │
 │                   │           │◄──── ok ─────────│               │             │                   │            │
 │                   │           │─ cobrar Bs 780 ─────────────────►│ aprobado    │                   │            │
 │                   │           │◄───────────────── approved ──────│             │                   │            │
 │                   │           │ (paid)           │               │             │                   │            │
 │                   │           │─ emitir 3 entradas ─────────────────────────────►│ códigos + PDF    │            │
 │                   │           │◄─────────────────────────────── ticketIds ──────│                   │            │
 │                   │           │─ enviar correo ───────────────────────────────────────────────────►│─ SMTP ───►│
 │                   │           │◄────────────────────────────────────────────── ok ─────────────────│            │
 │◄──── 201 Order (paid, emailSent:true) ─│                 │               │             │                   │            │
 │ GET /api/tickets/mine → muestra las entradas con QR                                                              │
```

### 13.2 Pago rechazado

```
orders: crea pending → events reserva → payments RECHAZA (tarjeta ...0000)
        → events libera los cupos → orden rejected / payment_declined → 201
Web: “El pago fue rechazado. Las entradas se liberaron.” + “Intentar con otra tarjeta”
```

### 13.3 Agotado

```
orders: crea pending → events responde “sin cupo suficiente”
        → orden rejected / sold_out → 201 (sin llamar a payments)
Web: “Agotado”
```

### 13.4 Correo caído

```
orders: … paid → tickets ok → notifications NO responde (timeout de 2 s)
        → emailSent = false → 201 (la orden sigue en paid)
Web: “Pago confirmado” + aviso “No pudimos enviarte el correo, pero tu compra es válida”
```

### 13.5 Ingreso al evento

```
Portero (web) → POST /api/checkin {code, eventId}
checkin → tickets: ¿existe? ¿es de este evento? ¿estado?
        → si es válida: tickets la marca como usada (atómico) + checkin guarda el ingreso → allowed
        → si no: rejected + reason (+ firstEntryAt)
Web: pantalla verde o roja a pantalla completa; el contador se actualiza.
Segundo escaneo del mismo código → rejected / already_used con la hora del primero.
```

### 13.6 Organizador publica un evento

```
POST /api/events {status:"draft"} → 201
PATCH /api/events/{id}/status {status:"published"} → 200
GET /api/events (cartelera pública) → ahora incluye el evento
```

---

## 14. Endpoints internos sugeridos (servicio a servicio)

La web **no** los usa. Son una propuesta para que orders y checkin se integren con los demás. Cada equipo puede ajustarlos, siempre que se respeten las reglas. Se recomienda protegerlos con un header compartido, por ejemplo `X-Internal-Key: <INTERNAL_API_KEY>`, y no publicarlos en Nginx (las rutas `/internal/*` no tienen `location`).

### 14.1 events

**Reservar cupos** (orders → events):

```
POST /internal/events/{eventId}/sectors/{sectorId}/reserve
{ "orderId": "o-1002", "quantity": 3 }
```

| Respuesta | Cuándo |
|---|---|
| `200 { "reserved": true, "available": 207 }` | Había cupo; `available` ya se descontó |
| `409 { "error": { "code": "sold_out", "message": "No quedan entradas suficientes en ese sector." } }` | No alcanza el cupo |
| `404` | El evento o el sector no existe, o el evento no está publicado |

- **Atómico:** `UPDATE sectors SET available = available - :q WHERE id = :id AND available >= :q`. Si no afecta ninguna fila, no hay cupo. Así nunca se vende de más, aunque lleguen compras simultáneas.
- Idempotente por `orderId`: si llega dos veces la misma reserva, no se descuenta dos veces.

**Liberar cupos** (orders → events, cuando el pago se rechaza):

```
POST /internal/events/{eventId}/sectors/{sectorId}/release
{ "orderId": "o-1003", "quantity": 2 }
→ 200 { "released": true, "available": 77 }
```

Idempotente por `orderId`.

### 14.2 payments

```
POST /internal/payments/charge
{
  "orderId": "o-1002",
  "amount": 780,
  "currency": "BOB",
  "card": { "number": "4242424242424242", "holder": "Camila Rojas", "expiry": "08/28", "cvc": "123" }
}
```

Respuesta `200`:

```json
{
  "transactionId": "pay-8f2a91",
  "orderId": "o-1002",
  "status": "approved",
  "amount": 780,
  "cardLast4": "4242",
  "createdAt": "2026-11-14T01:00:01.000Z"
}
```

- `status`: `"approved"` o `"declined"`. Un rechazo es `200` con `"declined"`, no un error HTTP.
- Regla: el número termina en `0000` → `declined`.
- Idempotencia: el mismo `orderId` devuelve la misma transacción.

### 14.3 tickets

**Emitir entradas** (orders → tickets):

```
POST /internal/tickets/issue
{
  "orderId": "o-1002",
  "userId": "u-cli-1",
  "holderName": "Camila Rojas",
  "eventId": "e-tormenta-andina",
  "eventName": "Tormenta Andina en vivo",
  "eventDate": "2026-12-01T00:30:00.000Z",
  "venue": "Teatro al Aire Libre Jaime Laredo",
  "city": "La Paz",
  "sectorName": "Preferencia",
  "quantity": 3
}
→ 201 { "tickets": [ Ticket, Ticket, Ticket ] }
```

Idempotente por `orderId`: si se repite, devuelve las mismas entradas.

**Consultar un código** (checkin → tickets):

```
GET /internal/tickets/by-code/{code}
→ 200 Ticket
→ 404 si no existe
```

**Marcar como usada** (checkin → tickets, de forma atómica):

```
POST /internal/tickets/by-code/{code}/use
{ "eventId": "e-jazz-patio", "usedAt": "2026-11-19T00:12:40.000Z" }
→ 200 Ticket (status "used")
→ 409 { "error": { "code": "already_used", "message": "…" }, "usedAt": "2026-11-19T00:04:10.000Z" } si ya estaba usada
```

**Contar las emitidas de un evento** (checkin → tickets, para `issued`):

```
GET /internal/tickets/count?eventId=e-jazz-patio
→ 200 { "eventId": "e-jazz-patio", "issued": 274, "used": 196 }
```

### 14.4 notifications

```
POST /internal/notifications/order-confirmation
{
  "to": "cliente@entradasya.bo",
  "customerName": "Camila Rojas",
  "orderId": "o-1002",
  "eventName": "Tormenta Andina en vivo",
  "eventDate": "2026-12-01T00:30:00.000Z",
  "venue": "Teatro al Aire Libre Jaime Laredo",
  "city": "La Paz",
  "sectorName": "Preferencia",
  "quantity": 3,
  "total": 780,
  "tickets": [
    { "id": "t-5003", "code": "EY-TA4F-8HZC" },
    { "id": "t-5004", "code": "EY-TA9B-1WQE" },
    { "id": "t-5005", "code": "EY-TA2N-6KVP" }
  ]
}
→ 202 { "sent": true }
```

Opcional, para la bienvenida (auth → notifications):

```
POST /internal/notifications/welcome
{ "to": "cliente@entradasya.bo", "name": "Camila Rojas" }
→ 202
```

> Como `orders` no recibe el correo del cliente en la compra, puede tomarlo del claim `email` del JWT.

---

## 15. Requisitos comunes a todos los servicios — infraestructura histórica no adoptada

1. **Configuración por variables de entorno:** puertos, conexión a la base, direcciones de otros servicios y secretos. Nada de esto va escrito en el código. Variables sugeridas:

   | Variable | Servicios | Ejemplo |
   |---|---|---|
   | `PORT` | todos | `4002` |
   | `DATABASE_URL` | los que tienen base | `postgres://events_user:***@localhost:5432/events_db` |
   | `JWT_SECRET` | auth (firma) y el resto (valida) | cadena larga y aleatoria |
   | `JWT_EXPIRES_IN` | auth | `8h` |
   | `INTERNAL_API_KEY` | orders, events, payments, tickets, notifications, checkin | cadena aleatoria |
   | `EVENTS_URL`, `PAYMENTS_URL`, `TICKETS_URL`, `NOTIFICATIONS_URL` | orders | `http://127.0.0.1:4002` |
   | `TICKETS_URL` | checkin | `http://127.0.0.1:4005` |
   | `HTTP_TIMEOUT_MS` | los que llaman a otros | `3000` |
   | `TICKETS_PDF_DIR` | tickets | `/var/lib/entradasya/tickets` |
   | `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM` | notifications | `localhost`, `1025` (Mailpit), `EntradasYA! <no-reply@entradasya.bo>` |
   | `WEB_URL` | notifications | `http://<ip-del-servidor>` |

2. **Una base de datos por servicio:** `auth_db`, `events_db`, `orders_db`, `payments_db`, `tickets_db` y `checkin_db`, cada una con su propio usuario de PostgreSQL. **Ningún servicio lee la base de otro**: si necesita un dato, lo pide por HTTP.
3. **Solo HTTP con JSON** entre servicios.
4. **Timeout en toda llamada a otro servicio** (de 2 a 3 s recomendado).
5. **Chequeo de salud.** No lo usa la web, pero sirve para Nginx y para el despliegue:

   ```
   GET /health
   → 200 { "status": "ok", "service": "events", "db": "ok", "time": "2026-11-18T03:00:00.000Z" }
   → 503 { "status": "degraded", "service": "events", "db": "down" }
   ```

6. **Logs en la consola**, con fecha, nivel y mensaje. Por ejemplo: `2026-11-18T03:00:00.000Z INFO order o-1002 paid (3 tickets)`.
7. **Un README por servicio** con los requisitos, las variables de entorno y los pasos para ejecutarlo.

---

## 16. Datos de prueba recomendados

Para que la web se vea igual con el backend real que con la API simulada, y para probar todos los casos, se sugiere sembrar estos datos. Las fechas son relativas a **hoy**, así siempre hay eventos vigentes y uno **hoy** para probar la portería.

### Usuarios (contraseña de todos: `entradas123`)

| id | Nombre | Correo | Rol |
|---|---|---|---|
| `u-cli-1` | Camila Rojas | `cliente@entradasya.bo` | customer |
| `u-cli-2` | Andrea Vargas | `andrea.vargas@entradasya.bo` | customer |
| `u-cli-3` | Luis Fernando Paz | `lfpaz@entradasya.bo` | customer |
| `u-org-1` | Marcelo Quispe | `organizador@entradasya.bo` | organizer |
| `u-org-2` | Valeria Gutiérrez | `valeria@productoraandes.bo` | organizer |
| `u-door-1` | Diego Mamani | `portero@entradasya.bo` | doorman |

### Eventos (cubren todos los casos)

| id | Nombre | Cat. | Cuándo | Ciudad | Estado | Caso que prueba |
|---|---|---|---|---|---|---|
| `e-jazz-patio` | Jazz en el patio: Cuarteto Illampu | concert | **hoy 20:00** | La Paz | published | Portería (evento de hoy) |
| `e-foro-emprende` | Foro de emprendimiento: de la idea a la primera venta | talk | +3 días 09:00 | Santa Cruz | published | — |
| `e-clasico-illimani` | Clásico paceño: Illimani FC vs. Deportivo Andino | sports | +5 días 16:00 | La Paz | published | Cupos grandes |
| `e-risas-altura` | Stand-up: risas en la altura | theater | +6 días 21:00 | Cochabamba | **cancelled** | No aparece en la cartelera |
| `e-arq-nube` | Arquitectura de software en la nube: casos reales | talk | +8 días 19:00 | Cochabamba | published | — |
| `e-final-voley` | Final de la Liga de Vóley: Santa Cruz vs. Cochabamba | sports | +9 días 18:00 | Cochabamba | published | **Agotado** (todos los sectores en 0) |
| `e-tormenta-andina` | Tormenta Andina en vivo | concert | +12 días 20:30 | La Paz | published, **featured** | Destacado; VIP casi agotado |
| `e-caporales-sur` | Noche de cumbia: Los Caporales del Sur | concert | +15 días 22:00 | Santa Cruz | published | — |
| `e-expo-emprende` | Expo Feria Santa Cruz: día del emprendedor | fair | +20 días 10:00 | Santa Cruz | published | — |
| `e-casa-espiritus` | La casa de los espíritus | theater | +25 días 20:00 | Sucre | published | — |
| `e-sinfonica-cine` | Sinfónica Juvenil: bandas sonoras del cine | concert | +30 días 19:30 | La Paz | published | — |
| `e-feria-libro` | Feria Internacional del Libro | fair | +40 días 10:00 | La Paz | published | — |
| `e-altiplano-rock` | Festival Altiplano Rock | concert | +60 días 14:00 | La Paz | **draft** | Solo visible para el organizador |
| `e-anio-nuevo` | Concierto de temporada: Orquesta de Cámara | concert | −21 días 19:30 | La Paz | published (pasado) | Entrada “usada” en el historial |

Los sectores, precios y cupos completos de cada evento están en el repo web: `src/mocks/data/events.json` (los pueden copiar tal cual).

### Entradas útiles para probar la portería (evento `e-jazz-patio`)

| Código | Estado | Resultado esperado al escanear en e-jazz-patio |
|---|---|---|
| `EY-JP7K-Q9XD` | valid (de Camila) | **allowed** (y la segunda vez, `already_used`) |
| `EY-JP3M-R2LA` | valid (de Camila) | allowed |
| `EY-JP5V-2NCX` | used hace 14 min (de Andrea) | `already_used` con `firstEntryAt` |
| `EY-TA4F-8HZC` | valid, pero de `e-tormenta-andina` | `wrong_event` |
| `EY-XXXX-0000` | no existe | `invalid` |

Las órdenes y entradas de ejemplo completas están en `src/mocks/data/orders.json`.

### Tarjetas de prueba

| Número | Resultado |
|---|---|
| `4242 4242 4242 4242` | Aprobada |
| `5100 0000 0000 1234` | Aprobada (solo cuentan los **últimos** 4 dígitos) |
| `4000 0000 0000 0000` | **Rechazada** (termina en 0000) |

---

## 17. Checklist de pruebas con curl

Supone Nginx en `http://localhost`. Guarden el token en una variable.

```bash
API=http://localhost/api

# 1. Login de cliente
TOKEN_C=$(curl -s -X POST $API/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"cliente@entradasya.bo","password":"entradas123"}' | jq -r .token)

# 2. Login inválido → 401 invalid_credentials
curl -s -X POST $API/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"cliente@entradasya.bo","password":"mala"}'

# 3. Cartelera (solo publicados y futuros, por fecha)
curl -s "$API/events?status=published" | jq '.[].name'

# 4. Filtros (sin tildes: "espiritus" debe encontrar "espíritus")
curl -s "$API/events?status=published&q=espiritus" | jq '.[].name'
curl -s "$API/events?status=published&category=sports&city=La%20Paz" | jq '.[].name'

# 5. Detalle
curl -s $API/events/e-tormenta-andina | jq '.sectors'

# 6. Borrador ajeno → 404
curl -s -o /dev/null -w "%{http_code}\n" $API/events/e-altiplano-rock

# 7. Compra exitosa → 201, status paid, 2 ticketIds
curl -s -X POST $API/orders -H "Authorization: Bearer $TOKEN_C" -H 'Content-Type: application/json' \
  -d '{"eventId":"e-tormenta-andina","sectorId":"s-ta-gen","quantity":2,"card":{"number":"4242424242424242","holder":"Camila Rojas","expiry":"08/28","cvc":"123"}}' | jq '{status,rejectionReason,emailSent,ticketIds}'

# 8. Pago rechazado → 201, rejected / payment_declined, y el available del sector NO baja
curl -s -X POST $API/orders -H "Authorization: Bearer $TOKEN_C" -H 'Content-Type: application/json' \
  -d '{"eventId":"e-tormenta-andina","sectorId":"s-ta-gen","quantity":2,"card":{"number":"4000000000000000","holder":"Camila Rojas","expiry":"08/28","cvc":"123"}}' | jq '{status,rejectionReason}'

# 9. Agotado → 201, rejected / sold_out
curl -s -X POST $API/orders -H "Authorization: Bearer $TOKEN_C" -H 'Content-Type: application/json' \
  -d '{"eventId":"e-final-voley","sectorId":"s-fv-gen","quantity":1,"card":{"number":"4242424242424242","holder":"Camila Rojas","expiry":"08/28","cvc":"123"}}' | jq '{status,rejectionReason}'

# 10. Cantidad inválida → 400 invalid_quantity
curl -s -X POST $API/orders -H "Authorization: Bearer $TOKEN_C" -H 'Content-Type: application/json' \
  -d '{"eventId":"e-tormenta-andina","sectorId":"s-ta-gen","quantity":7,"card":{"number":"4242424242424242","holder":"C","expiry":"08/28","cvc":"123"}}'

# 11. Con notifications APAGADO: la compra sigue en paid y emailSent=false
#     (repetir la prueba 7 con el servicio detenido)

# 12. Historial y entradas
curl -s $API/orders/mine -H "Authorization: Bearer $TOKEN_C" | jq '.[0]'
curl -s $API/tickets/mine -H "Authorization: Bearer $TOKEN_C" | jq '.[].code'

# 13. PDF
curl -s -H "Authorization: Bearer $TOKEN_C" -o entrada.pdf $API/tickets/t-5001/pdf && file entrada.pdf

# 14. Portero
TOKEN_D=$(curl -s -X POST $API/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"portero@entradasya.bo","password":"entradas123"}' | jq -r .token)
curl -s -X POST $API/checkin -H "Authorization: Bearer $TOKEN_D" -H 'Content-Type: application/json' \
  -d '{"code":"EY-JP7K-Q9XD","eventId":"e-jazz-patio"}' | jq '{result,reason}'   # allowed
curl -s -X POST $API/checkin -H "Authorization: Bearer $TOKEN_D" -H 'Content-Type: application/json' \
  -d '{"code":"EY-JP7K-Q9XD","eventId":"e-jazz-patio"}' | jq '{result,reason,firstEntryAt}'   # already_used
curl -s -X POST $API/checkin -H "Authorization: Bearer $TOKEN_D" -H 'Content-Type: application/json' \
  -d '{"code":"EY-TA4F-8HZC","eventId":"e-jazz-patio"}' | jq '{result,reason,ticketEventName}'   # wrong_event
curl -s -X POST $API/checkin -H "Authorization: Bearer $TOKEN_D" -H 'Content-Type: application/json' \
  -d '{"code":"EY-XXXX-0000","eventId":"e-jazz-patio"}' | jq '{result,reason}'   # invalid
curl -s $API/checkin/events/e-jazz-patio/stats -H "Authorization: Bearer $TOKEN_D" | jq '{entered,issued}'

# 15. Rol incorrecto → 403 (un cliente intenta validar)
curl -s -o /dev/null -w "%{http_code}\n" -X POST $API/checkin -H "Authorization: Bearer $TOKEN_C" \
  -H 'Content-Type: application/json' -d '{"code":"EY-JP3M-R2LA","eventId":"e-jazz-patio"}'

# 16. Organizador
TOKEN_O=$(curl -s -X POST $API/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"organizador@entradasya.bo","password":"entradas123"}' | jq -r .token)
curl -s $API/events/mine -H "Authorization: Bearer $TOKEN_O" | jq '.[] | {name,status}'
curl -s "$API/orders/stats?eventId=e-tormenta-andina" -H "Authorization: Bearer $TOKEN_O" | jq '{ticketsSold,revenue,capacity}'
curl -s -X PATCH $API/events/e-altiplano-rock/status -H "Authorization: Bearer $TOKEN_O" \
  -H 'Content-Type: application/json' -d '{"status":"published"}' | jq .status
```

Criterios para dar por buena la integración:
- [ ] Todas las respuestas de error tienen la forma `{ error: { code, message } }` y el mensaje en español.
- [ ] Las fechas vienen en ISO 8601 con zona horaria.
- [ ] Un evento agotado no permite comprar: la orden queda `rejected` / `sold_out`.
- [ ] Un pago rechazado libera los cupos (el `available` vuelve a su valor).
- [ ] La compra se completa aunque notifications esté apagado (`emailSent: false`).
- [ ] Un segundo escaneo del mismo código se rechaza con `already_used` y `firstEntryAt`.
- [ ] Dos compras simultáneas nunca superan el cupo.
- [ ] Cada servicio responde `GET /health`.

---

## 18. Puntos abiertos para acordar

| # | Tema | Propuesta del equipo web | Alternativas |
|---|---|---|---|
| 1 | **Imagen del evento** | Hoy la web envía la imagen como **data URL** (`data:image/jpeg;base64,…`, máximo ~1,5 MB) dentro de `imageUrl`. events puede guardarla tal cual, o guardarla en disco y devolver una URL pública | Un endpoint `POST /events/{id}/image` (multipart) que devuelva `{ imageUrl }`. Si lo hacen, ajustamos la web |
| 2 | Rutas con o sin prefijo | Nginx quita `/api` y cada servicio implementa `/auth/...`, `/events/...`, etc. (§5) | Cada servicio monta sus rutas bajo `/api/<servicio>` y Nginx no reescribe |
| 3 | `GET /orders/stats` | Lo calcula orders con sus órdenes + datos de events por HTTP | Un servicio aparte o que events exponga las ventas por sector |
| 4 | Cancelación de un evento con ventas | v1: el evento sale de la cartelera; las órdenes y entradas no cambian | Pasar las órdenes a `cancelled` y las entradas a `cancelled` (checkin las rechazaría como `invalid`) |
| 5 | Registro con rol | La web deja elegir el rol al registrarse (simplifica las demos) | Solo `customer` en el registro y los otros roles creados por un administrador o una semilla |
| 6 | Paginación | Sin paginación en v1 | `?page=&pageSize=` con `{ items, total }` si las listas crecen |
| 7 | Moneda | Bs con decimales (`number`) | Centavos enteros (habría que avisar; la web dividiría por 100) |
| 8 | Endpoint `/auth/me` | No es necesario | Si lo agregan, la web puede usarlo para refrescar el nombre |

Cualquier cambio sobre este contrato: avisen al equipo web con el endpoint, el campo y un ejemplo de la respuesta nueva. Del lado web se adapta en un solo archivo por servicio.

---

## 19. Referencia de tipos (TypeScript)

Copia exacta de los tipos que usa la web. Pueden servir para generar DTOs en su lenguaje.

```ts
// ---------- auth ----------
export type Role = 'customer' | 'organizer' | 'doorman'

export interface User {
  id: string
  name: string
  email: string
  role: Role
}

export interface AuthResponse {
  /** JWT con `sub`, `name`, `email`, `role` y `exp`. */
  token: string
  user: User
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  name: string
  email: string
  password: string
  role?: 'customer'
}

// ---------- events ----------
export type EventStatus = 'draft' | 'published' | 'cancelled'
export type EventCategory = 'concert' | 'sports' | 'theater' | 'fair' | 'talk'

export interface Sector {
  id: string
  name: string
  /** Precio en bolivianos (Bs). */
  price: number
  capacity: number
  available: number
}

export interface EventItem {
  id: string
  organizerId: string
  name: string
  description: string
  category: EventCategory
  /** Fecha y hora de inicio, ISO 8601. */
  date: string
  venue: string
  city: string
  /** Imagen del evento. Si es null, la web dibuja un cartel tipográfico. */
  imageUrl: string | null
  status: EventStatus
  featured: boolean
  sectors: Sector[]
  createdAt: string
}

export interface EventFilters {
  q?: string
  category?: EventCategory
  city?: string
}

export interface SectorInput {
  id?: string
  name: string
  price: number
  capacity: number
}

export interface EventInput {
  name: string
  description: string
  category: EventCategory
  date: string
  venue: string
  city: string
  imageUrl: string | null
  status: EventStatus
  sectors: SectorInput[]
}

// ---------- orders ----------
export type OrderStatus = 'pending' | 'paid' | 'rejected' | 'cancelled'
export type OrderRejection = 'sold_out' | 'payment_declined'

export type PaymentStatus = 'not_started' | 'pending' | 'approved' | 'declined' | 'unknown'
export type TicketIssuanceStatus = 'not_started' | 'pending' | 'issued' | 'failed'
export type ProcessingStatus = 'processing' | 'completed' | 'recovery_required'

export interface Order {
  id: string
  userId: string
  eventId: string
  eventName: string
  eventDate: string
  venue: string
  city: string
  sectorId: string
  sectorName: string
  quantity: number
  unitPrice: number
  total: number
  status: OrderStatus
  paymentStatus: PaymentStatus
  ticketIssuanceStatus: TicketIssuanceStatus
  processingStatus: ProcessingStatus
  rejectionReason: OrderRejection | null
  /** Últimos 4 dígitos de la tarjeta usada. */
  cardLast4: string
  /** false si el correo de confirmación no se pudo enviar (la compra sigue siendo válida). */
  emailSent: boolean
  ticketIds: string[]
  createdAt: string
}

export interface CardInput {
  number: string
  holder: string
  expiry: string
  cvc: string
}

export interface CreateOrderInput {
  eventId: string
  sectorId: string
  /** Entre 1 y 6 entradas por compra. */
  quantity: number
  card: CardInput
}

export interface SectorSales {
  sectorId: string
  sectorName: string
  price: number
  sold: number
  capacity: number
  revenue: number
}

export interface DailySales {
  /** Fecha YYYY-MM-DD. */
  date: string
  sold: number
}

export interface SalesStats {
  eventId: string
  eventName: string
  eventDate: string
  status: EventStatus
  ticketsSold: number
  capacity: number
  revenue: number
  bySector: SectorSales[]
  byDay: DailySales[]
}

// ---------- tickets ----------
export type TicketStatus = 'valid' | 'used' | 'cancelled'

export interface Ticket {
  id: string
  /** Código único que va en el QR. */
  code: string
  orderId: string
  userId: string
  eventId: string
  eventName: string
  eventDate: string
  venue: string
  city: string
  sectorName: string
  holderName: string
  status: TicketStatus
  usedAt: string | null
  issuedAt: string
}

// ---------- checkin ----------
export type CheckinReason = 'invalid' | 'wrong_event' | 'already_used'

export interface CheckinInput {
  code: string
  eventId: string
}

export interface CheckinResult {
  result: 'allowed' | 'rejected'
  reason: CheckinReason | null
  code: string
  holderName: string | null
  sectorName: string | null
  /** Evento al que pertenece la entrada (útil cuando es de otro evento). */
  ticketEventName: string | null
  /** Hora del primer ingreso, si la entrada ya fue usada. */
  firstEntryAt: string | null
  checkedAt: string
}

export interface CheckinRecord {
  code: string
  holderName: string
  sectorName: string
  at: string
  doormanName: string
}

export interface CheckinStats {
  eventId: string
  entered: number
  issued: number
  recent: CheckinRecord[]
}

// ---------- errores ----------
export interface ApiErrorBody {
  error: {
    code: string
    message: string
  }
}
```


## 20. Revisión funcional v1.1 — reglas normativas

Esta sección corrige ambigüedades del borrador original sin cambiar las rutas públicas ni la convención camelCase. No define infraestructura, puertos, gateway o despliegue. Los ejemplos previos se interpretan sujetos a estas reglas.

### 20.1 Compra idempotente y recuperación

`POST /orders` requiere `Idempotency-Key: <string única>` además del JWT. La web genera una clave por intento deliberado de compra y la conserva ante doble clic, timeout o reintento. Una compra nueva elegida explícitamente usa otra clave.

- La clave se delimita por usuario autenticado. Mismo usuario, clave y payload: misma orden, sin nueva reserva, cobro o emisión.
- Misma clave con payload distinto: `409 idempotency_conflict`. Comparar el contenido normalizado sin retener PAN/CVC ni volcarlos a logs; la comparación de datos sensibles puede usar un resumen autenticado temporal, nunca registrar esos valores.
- Nueva orden terminada: `201`. Repetición terminada: `200`. Orden todavía en proceso o esperando reconciliación técnica: `202` con `Order` y `Location: /api/orders/{id}`.
- Si el navegador pierde la respuesta, repetir POST con la misma clave. Una vez conocido el ID, consultar `GET /orders/{id}`. No crear automáticamente otra compra.
- La garantía dura mientras exista el estado en memoria. Un reinicio global reinicia la demo; no prometer recuperación persistente ni reintentar automáticamente compras de una sesión anterior al reinicio.

Campos adicionales obligatorios en `Order` (también en listas y detalle):

```ts
paymentStatus: 'not_started' | 'pending' | 'approved' | 'declined' | 'unknown'
ticketIssuanceStatus: 'not_started' | 'pending' | 'issued' | 'failed'
processingStatus: 'processing' | 'completed' | 'recovery_required'
```

- `status: paid` significa pago aprobado, no garantiza PDFs/tickets listos. Mostrar entradas únicamente cuando `ticketIssuanceStatus: issued`.
- `rejected/payment_declined` solo con rechazo explícito. `rejected/sold_out` solo si no se pudo reservar por falta de cupo.
- Timeout en payments: `pending`, `paymentStatus: unknown`, `processingStatus: recovery_required`; no liberar cupos ni cobrar con otro orderId hasta resolver el resultado.
- Pago aprobado y fallo de tickets: `paid`, emisión `failed`, procesamiento `recovery_required`; conservar cupos y reintentar emisión idempotente para el mismo orderId. No presentar “compra fallida, vuelva a pagar”.
- Pago rechazado con liberación fallida: conservar rechazo, pero `processingStatus: recovery_required`. No mostrar “cupos liberados” hasta confirmar compensación. Mientras tanto, informar que la liberación sigue pendiente.
- `completed` significa que los pasos obligatorios finalizaron (incluida compensación si corresponde); no exige correo exitoso.
- Errores de autenticación/validación previos a la creación conservan sus códigos HTTP. Un fallo técnico no se convierte en rechazo de negocio.

**Presupuesto de tiempo:** conservar los 8 s del frontend y limitar la espera síncrona de orders a 6 s en total. Cada llamada usa como máximo el presupuesto restante; no sumar timeouts independientes de 3 s. Correo tiene como máximo 1 s y nunca bloquea ni revierte el resultado de compra. Si un paso obligatorio sigue pendiente, devolver `202` antes del límite. El procesamiento/reconciliación continúa dentro del proceso local mientras esté ejecutándose. Si falta información para resolverlo con seguridad, mantener `recovery_required`, sin inventar un resultado.

La web consulta la orden cada 2 s mientras está procesándose, detiene el sondeo al salir de la pantalla y, tras 30 s, ofrece consultar nuevamente sin generar otra compra. Ante `recovery_required`, mostrar el estado conocido y evitar reintentos con otra clave.

### 20.2 Reservas y precios

- events es dueño del cupo. Reserva y liberación se realizan bajo exclusión mutua en memoria; no basta una lectura seguida de escritura sin protección.
- Registrar reserva por orderId con evento, sector, cantidad, estado y precio cotizado. Liberar toma la cantidad de esa reserva, no confía en una cantidad nueva del llamador; liberar una reserva inexistente devuelve `404`, repetir una liberada no incrementa cupo.
- Repetir reserva con mismos parámetros devuelve el resultado original; cambiar parámetros para el mismo orderId devuelve `409 idempotency_conflict`. Una reserva liberada no se reactiva al repetirla.
- La respuesta exitosa de reserve agrega `unitPrice`, `total`, `currency: "BOB"`, `eventId`, `sectorId` y `quantity`. orders usa esa cotización autoritativa para el pago, no un precio enviado por la web ni una lectura anterior.
- La reserva valida publicación y cierre de ventas en la misma sección crítica que descuenta cupo.
- Agregar `POST /internal/events/{eventId}/sectors/{sectorId}/confirm` con `{ "orderId": "..." }`: convierte reserva en venta después del pago aprobado sin descontar cupos otra vez. Es idempotente; una reserva liberada no puede confirmarse. Confirmación incierta requiere reconciliación.
- No hay vencimiento automático de reservas en esta demo: no liberar por timeout si el pago puede haberse aprobado. Documentar reservas pendientes y reset global de datos de prueba.

### 20.3 Ventas, dinero y edición de sectores

- `capacity - available` = reservadas pendientes + confirmadas; no usarlo para facturación ni cantidad vendida.
- Ventas e ingresos se calculan a partir de órdenes pagadas. Calcular ingresos con importes históricos de cada orden, no con el precio actual multiplicado por lo vendido.
- El JSON conserva Bs con hasta dos decimales. Internamente convertir a centavos enteros o usar decimal exacto. Validar importes finitos, no negativos y con máximo dos decimales; no calcular dinero con flotantes binarios sin control.
- Al editar capacidad, preservar todos los cupos ocupados: `availableNueva = capacityNueva - ocupadas`. Si queda negativa: `409 capacity_below_sold` (nombre conservado por compatibilidad; el mensaje debe mencionar reservas y ventas).
- Un sector con reservas o ventas no se elimina: `409 sector_has_sales`, con mensaje acorde. IDs duplicados o de otro evento: `400 invalid_event`.
- Cambiar el precio afecta solo compras nuevas. Una reserva ya creada conserva su cotización.

### 20.4 Estados, fechas y cancelación

- `POST /events` permite únicamente `draft` o `published`.
- `PUT /events/{id}` y `PATCH /events/{id}/status` comparten validación: draft → published/cancelled; published → cancelled; conservar el estado actual es idempotente. No published → draft ni cancelled → published/draft. No modificar un evento cancelado salvo futura regla expresa.
- Publicar exige fecha futura y todos los campos válidos. Editar textos de un evento pasado no exige volver futura su fecha, pero no permite reabrir ventas.
- Cierre de venta: `now >= event.date` impide nuevas reservas/compras (`404 not_found`, conservando el contrato). La ventana de seis horas de cartelera es solo visibilidad, no autorización de compra.
- Cancelar un evento con alguna reserva pendiente o venta confirmada devuelve `409 event_has_commitments`. Cancelar sin compromisos lo oculta de cartelera y evita nuevas reservas. Reembolsos y anulación coordinada quedan fuera de esta etapa.
- Cancelación y reserva se sincronizan en events para no aceptar una reserva concurrente después de cancelar.
- Los snapshots de órdenes/tickets conservan fecha/lugar originales. Hasta definir propagación, rechazar cambios de fecha, lugar o ciudad cuando existan reservas/ventas (`409 event_has_commitments`). Texto e imagen siguen editables.

### 20.5 Roles y acceso a reportes

- Registro público solo crea `customer`. Para compatibilidad se admite `role: "customer"`; organizer/doorman devuelve `403 forbidden`. Los otros roles se proporcionan mediante usuarios semilla. La web elimina el selector de rol del registro. Role omitido equivale a customer; un valor desconocido devuelve 400 invalid_request.
- Cada servicio valida JWT y propiedad, no solo la web.
- En esta demo no hay asignación portero-evento: un doorman puede operar sobre cualquier evento publicado válido. Esto es una simplificación explícita, no un modelo de asignaciones.
- Para que checkin compruebe existencia y propiedad sin añadir dependencia con events, agregar `GET /internal/tickets/events/{eventId}/context`. tickets consulta events por HTTP y devuelve `{ eventId, organizerId, status }`; no consulta su almacenamiento interno. Un evento sin tickets sigue existiendo y devuelve conteos cero. Esta es una nueva dependencia interna tickets → events.
- Estadísticas: organizador solo para su evento; portero según regla demo. No devolver registros de eventos ajenos a organizadores. Usar `404` para inexistentes/no visibles.
- orders obtiene datos actuales de events por HTTP para reportes, incluso eventos sin órdenes. Snapshots no reemplazan datos actuales de capacidad/estado/propietario.

### 20.6 Check-in: fuente de verdad y recuperación

**tickets es la fuente de verdad del consumo único**; checkin registra la auditoría y sirve las estadísticas. No existe una transacción atómica compartida entre ambos servicios.

Ampliar el request interno `POST /internal/tickets/by-code/{code}/use`:

```json
{
  "eventId": "e-jazz-patio",
  "scanId": "identificador-unico-del-intento",
  "doormanId": "u-door-1",
  "doormanName": "Diego Mamani"
}
```

- checkin genera y conserva scanId durante los reintentos internos del mismo intento. tickets asigna `usedAt` con su reloj, no acepta la hora arbitraria del portero.
- En una única operación protegida tickets valida existencia, evento y estado, y guarda consumo, scanId y portero.
- Primer consumo o repetición del mismo scanId: `200 { ticket, usage: { scanId, eventId, usedAt, doormanId, doormanName } }`. Misma scanId con parámetros distintos: `409 idempotency_conflict`.
- Otro scanId sobre ticket usado: `409 already_used` con `usedAt` original. Evento distinto: `409 wrong_event`; cancelado: `409 invalid`; inexistente: `404 not_found`. checkin transforma estos resultados al `CheckinResult` público existente.
- Un segundo escaneo del navegador crea otro intento y se rechaza. Solo los reintentos internos de una operación usan el mismo scanId.
- Si tickets consumió pero checkin no registró, reintentar con scanId permite recuperar el mismo resultado sin autorizar un nuevo ingreso. Auditoría local idempotente por ticket/scanId.
- Agregar `GET /internal/tickets/events/{eventId}/usages`, con lista de usos completos. checkin puede reconstruir auditoría después de una falla y calcula entered/recent a partir de usos confirmados reconciliados, no de consultas exitosas del código.
- Si no puede determinar el resultado por timeout, devolver `503 service_unavailable`, no allowed ni invalid. Un reescaneo posterior puede mostrar already_used, con hora del consumo efectivo.
- Con reinicios independientes puede quedar estado incoherente por ser memoria: reiniciar el conjunto con semillas consistentes para pruebas repetibles.

### 20.7 Tarjetas, correos y datos de prueba

- Mantener el payload card por compatibilidad con la web, pero usar exclusivamente tarjetas ficticias. No almacenar ni loguear número completo, CVC o cuerpo de compra. Persistir en memoria solo cardLast4 y datos no sensibles necesarios para el resultado.
- Para la confirmación de correo síncrona usar `200 { "sent": true }` solo cuando notifications haya confirmado el envío simulado o entrega SMTP configurada. `202` significa aceptado, no enviado: no basta para marcar emailSent true.
- Fallo/timeout de correo deja emailSent false y no invalida compra. En demo no implica entrega real al destinatario.
- Semillas compartidas consistentes: cupos = capacidad menos reservas/ventas, órdenes pagadas corresponden a entradas emitidas, y tickets usados corresponden a usos/auditorías. Preparar también escenarios fallidos deliberados identificados como tales.

### 20.8 Cambios requeridos en frontend y pruebas

Cambios de integración:
1. Enviar Idempotency-Key por intento y conservarla en reintentos.
2. Aceptar 200/201/202 con Order; soportar los tres campos de procesamiento nuevos y recuperación sin repetir cobro.
3. No inferir ventas de available; usar orders/stats.
4. Registro únicamente customer.
5. Mostrar conflictos de cancelación/edición y distinguir cupos ocupados de ventas.

Se mantienen rutas, camelCase, importes en Bs, listas completas, tipos públicos Ticket y CheckinResult. Los tres campos de §20.1 ya están incorporados al tipo Order de §19; deben incorporarse también a los fixtures frontend. Los ejemplos de §17 siguen siendo válidos para caminos felices; ya no prueban por sí solos toda la integración.

Pruebas adicionales obligatorias: doble POST con misma clave (una orden); misma clave/payload distinto (409); pago con respuesta perdida (sin segundo cobro); emisión fallida tras pago (paid sin tickets listos); fallo de liberación (sin mensaje falso de liberación); dos compras por último cupo (solo una reserva); edición concurrente conserva ocupadas; cancelación con compromisos (409); dos escaneos concurrentes (un consumo); fallo de auditoría tras consumo (recuperable sin segundo ingreso); organizador ajeno sin reportes; registro privilegiado rechazado.


## 21. Alineación frontend y autenticación v1.2 — referencia de implementación

**Veredicto:** fijar ahora la semántica de compra, tipos y JWT evita duplicación de compras y divergencia entre equipos. Esta sección precisa §§3, 6, 8, 19 y 20. Ante diferencias, prevalece §21, luego §20. No decide PDF/QR, correo, gateway ni infraestructura. Su implementación completa y la revisión global del documento quedan pendientes; no se afirma que el código web ya sea compatible.

### 21.1 Sesión y autorización

- Contrato de roles único: customer, organizer, doorman; no variantes en español.
- Registro: name/email/password; role opcional restringido a customer. Sin selector en web. Organizer/doorman válidos solicitados públicamente → 403 forbidden; cualquier otro valor → 400 invalid_request.
- Registro exitoso devuelve 201 y login 200 con `{ token, user }` según §6. JWT y user deben coincidir en id/sub, name, email y role.
- Normalizar email con trim y minúsculas; no modificar silenciosamente la contraseña. Conservar reglas de longitud y hash de §6.
- Usuarios semilla de §16 permiten probar los tres roles; solo datos ficticios. No hay endpoint público para elevar privilegios.
- JWT: HS256, sub/name/email/role/exp obligatorios; iat emitido por auth. Duración 8 horas. Cada backend verifica firma, algoritmo permitido, expiración y claims; rechazar alg=none, roles desconocidos y sub vacío. El secreto nunca forma parte del bundle o variables públicas del frontend.
- La web interpreta claims solo para presentación, nunca como prueba de autorización. userId, organizerId y portero se derivan del token verificado, no del request público.
- Token vencido/ausente/inválido en rutas protegidas → 401 unauthorized. Rol incorrecto → 403 forbidden. Recurso privado inexistente o de otro propietario → 404 not_found.
- Login incorrecto → 401 invalid_credentials: mostrar error del formulario, no un bucle de redirección. El interceptor de sesión aplica a peticiones protegidas con token, no al login/register.
- Sin refresh tokens ni logout backend en esta etapa. Al vencer, limpiar estado y pedir login; al cerrar sesión, borrar token, usuario y datos privados en memoria y detener sondeos. Las peticiones tardías de una sesión anterior no deben repoblar datos de la nueva sesión.
- Propuesta mínima sin persistencia de sesión: token en memoria; recargar la página requiere login. Evitar introducir almacenamiento persistente sin acuerdo adicional. /auth/me no es obligatorio.
- Ocultar pantallas y acciones por rol mejora UX, pero backend siempre vuelve a verificar permisos. Al volver a login se puede conservar una ruta local de destino, nunca ejecutar automáticamente una compra.

### 21.2 Ciclo de compra e idempotencia

1. Validar formulario; al confirmar una compra generar UUID con crypto.randomUUID() como Idempotency-Key. Header obligatorio: string no vacía, máximo 128 caracteres; ausente/inválido → 400 invalid_request antes de crear orden.
2. Congelar payload del intento y deshabilitar doble envío visual. El backend además registra la clave atómicamente por sub, de modo que solicitudes concurrentes compartan una única ejecución.
3. 201 = orden nueva finalizada; 200 = misma orden recuperada; 202 = orden no finalizada. Todos devuelven Order completo y los tres campos de procesamiento, nunca un cuerpo vacío. Respuestas sin orden son errores con el esquema común.
4. Timeout/error de red no significa rechazo. Repetir exactamente el mismo intento con la misma clave; no generar otra silenciosamente. Si ya se conoce order.id, preferir GET /orders/{id}.
5. 409 idempotency_conflict → mostrar conflicto, no regenerar clave automáticamente. Volver a una compra nueva exige acción explícita y no debe usarse para eludir una compra con resultado incierto.
6. La clave se conserva con el intento mientras la aplicación siga abierta. No persistir tarjeta/CVC en almacenamiento del navegador. Si se pierde el intento por recarga, iniciar sesión y consultar historial antes de intentar otra compra; no prometer deduplicación tras reset de memoria del servidor.
7. GET /orders/{id} siempre devuelve 200 Order para un recurso visible, aunque siga pending. No cobra ni reinicia tareas. Location en POST es una ayuda, no imprescindible: la web puede construir /api/orders/{id} desde id.

### 21.3 Estados válidos y presentación

| Situación | status | paymentStatus | ticketIssuanceStatus | processingStatus | UI |
|---|---|---|---|---|---|
| Reservando cupo | pending | not_started | not_started | processing | Procesando compra |
| Esperando pago | pending | pending | not_started | processing | Procesando pago |
| Sin cupo confirmado | rejected | not_started | not_started | completed | Agotado; rejectionReason=sold_out |
| Pago rechazado, cupo liberado | rejected | declined | not_started | completed | Pago rechazado; rejectionReason=payment_declined |
| Pago rechazado, liberación pendiente | rejected | declined | not_started | recovery_required | Pago rechazado; liberación pendiente |
| Pago incierto por timeout | pending | unknown | not_started | recovery_required | Verificando pago; no volver a pagar |
| Pago aprobado, preparando entradas | paid | approved | pending | processing | Pago confirmado; preparando entradas |
| Pago aprobado, emisión fallida o incierta | paid | approved | failed | recovery_required | Pago confirmado; entradas pendientes de recuperación |
| Compra lista | paid | approved | issued | completed | Pago confirmado; ver entradas |

- rejectionReason es null salvo rejected. ticketIds=[] hasta emisión confirmada; issued requiere exactamente quantity IDs distintos. failed representa emisión fallida o resultado desconocido que debe reconciliarse, no ausencia garantizada de tickets.
- Si el pago se aprobó pero confirmación de reserva o resultado técnico requiere recuperación, conservar paid/approved y recovery_required, con emisión not_started o su estado efectivo. No emitir antes de resolver la confirmación de reserva.
- Un timeout de reserva conserva pending/not_started/not_started/recovery_required hasta recuperar reserva por la misma orden o confirmar que no ocurrió. No asumir sold_out por error técnico.
- cancelled sigue reservado a futuras reglas: la UI puede mostrarlo en datos históricos, pero no ofrece cancelar compras ni supone reembolsos.
- processingStatus manda sobre el fin del sondeo; status=paid por sí solo no significa operación terminada. Un 202 puede contener paid si faltan entradas.
- No mostrar enlaces a entradas antes de issued. Una vez issued, usar los endpoints existentes de tickets; el formato PDF/QR sigue pendiente, no se redefine aquí.
- Ante completed/rejected puede ofrecerse otro intento explícito con nueva clave. Ante recovery_required no ofrecer recompra directa: permitir consultar estado/historial.
- emailSent no determina pago ni disponibilidad de entradas; política visual definitiva del correo pendiente. No inferir error de compra a partir de false.

### 21.4 Sondeo, errores y mocks

- Tras 202 consultar GET cada 2 s, sin solapar requests. Hacer lo mismo si una respuesta recuperada tiene processingStatus distinto de completed. Parar al completar, salir de pantalla, cerrar sesión o después de 30 s.
- Al agotar 30 s mostrar “La compra sigue en proceso. Puedes consultar su estado sin volver a pagar”, con botón Consultar estado (GET). recovery_required permite seguimiento con el mismo límite; no expone botón de nuevo cobro.
- En un GET fallido conservar el último estado conocido. 401 termina sesión, 403/404 detienen sondeo, 5xx o red permiten consultar después sin declarar rechazo de pago. Toda respuesta se aplica solo si corresponde a la sesión y orden vigentes.
- 400/401/403/404 antes de crear orden muestran el mensaje y no un resultado de pago rechazado. Si ya hubo un timeout con resultado desconocido, conservar esa incertidumbre hasta recuperar la orden; un error posterior no prueba que nunca se creó.
- Agregar fixtures de cada fila de §21.3, con campos siempre presentes; los mocks simulan transiciones consultables e idempotencia, no solo cambian un texto en la pantalla.
- Crear pruebas frontend para: doble clic; timeout POST y recuperación con misma clave; 202 seguido de completed; paid con emisión pendiente; recuperación tras fallo; 401 en petición protegida; 401 de login sin redirección repetida; 403 por rol; 404 ajeno; logout durante sondeo; registro sin selector.

Ejemplo de POST pendiente (todos los campos históricos de Order también se incluyen):

```json
{
  "id": "o-1002", "userId": "u-cli-1",
  "eventId": "e-tormenta-andina", "eventName": "Tormenta Andina en vivo",
  "eventDate": "2026-12-01T00:30:00.000Z", "venue": "Teatro al Aire Libre Jaime Laredo", "city": "La Paz",
  "sectorId": "s-ta-pref", "sectorName": "Preferencia", "quantity": 3,
  "unitPrice": 260, "total": 780, "cardLast4": "4242",
  "status": "paid", "paymentStatus": "approved", "ticketIssuanceStatus": "pending",
  "processingStatus": "processing", "rejectionReason": null,
  "emailSent": false, "ticketIds": [], "createdAt": "2026-11-18T03:00:00.000Z"
}
```

### 21.5 Entrega al equipo frontend

Aplicar cambios reales en tipos Order/RegisterInput, cliente HTTP (header y códigos), sesión, formulario de registro, pantallas de resultado y mocks. No basta leer el documento: verificar las pruebas de §21.4 contra mocks y luego servicios. Backend respeta los mismos contratos, sin exigir BD. PDF/QR, correo e infraestructura siguen pendientes de decisión/implementación; esta revisión no los declara aprobados ni terminados.
