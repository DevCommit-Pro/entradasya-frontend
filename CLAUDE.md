# EntradasYA! — Guía del proyecto web

Aplicación web de **EntradasYA!**, una plataforma de venta de entradas para conciertos, partidos, teatro, ferias y charlas. Es la **única interfaz** del sistema y atiende a tres roles. No guarda datos propios: todo lo consume, por HTTP/JSON, de los servicios del backend detrás de Nginx.

Interfaz en español (`<html lang="es">`), moneda en bolivianos (Bs) y fechas en formato `es-BO`.

---

## 1. Producto

### Roles

| Rol | Valor en la API | Qué hace en la web | Inicio |
|---|---|---|---|
| Cliente | `customer` | Se registra, ve la cartelera, compra, consulta sus compras y descarga sus entradas | `/` |
| Organizador | `organizer` | Crea y edita eventos con sectores (precio y cupo), los publica o cancela y ve ventas e ingresos | `/organizador` |
| Portero | `doorman` | Escanea o escribe el código de una entrada y registra el ingreso al evento | `/porteria` |

### Reglas de negocio que la interfaz debe respetar

- **Eventos:** pueden estar en estado `draft` (borrador), `published` (publicado) o `cancelled` (cancelado). Solo los publicados y futuros aparecen en la cartelera.
- **Sectores:** cada evento tiene uno o más (General, Preferencia, VIP…), con su precio y su cupo. Nunca se vende más que el cupo disponible.
- **Compras** (contrato §20.1 y §21.2–§21.4):
  - entre **1 y 6 entradas** por compra, todas de un mismo sector; las ventas cierran cuando empieza el evento;
  - cada intento de compra lleva un header **`Idempotency-Key`** (UUID generado al confirmar). Ante un timeout o un error de red se **reintenta con la misma clave**: nunca se genera otra en silencio. Una compra nueva solo empieza por una acción explícita;
  - `POST /orders` responde `201` (nueva y terminada), `200` (repetición) o `202` (en proceso). Si no terminó, la web **sondea** `GET /orders/:id` cada 2 s, durante 30 s como máximo, y luego ofrece “Consultar estado”;
  - la orden tiene 4 estados que se leen juntos: `status`, `paymentStatus`, `ticketIssuanceStatus` y `processingStatus`. **Toda la presentación sale de `orderPresentation(order)`** (`lib/labels.ts`), que implementa la tabla de §21.3;
  - las entradas se muestran **solo** si `ticketIssuanceStatus === 'issued'`. Con `recovery_required` **nunca** se ofrece volver a pagar;
  - un rechazo por falta de cupo es `rejected` + `sold_out` (“Agotado”); un pago rechazado es `rejected` + `payment_declined`;
  - `emailSent: false` no es un error de compra.
- **Cupos y ventas:** `capacity − available` son cupos **ocupados** (vendidos + reservados), no ventas. Las ventas e ingresos salen solo de `orders/stats`.
- **Eventos del organizador:**
  - transiciones válidas: `draft → published | cancelled` y `published → cancelled`;
  - publicar exige una fecha futura;
  - con reservas o ventas no se puede cancelar, ni cambiar la fecha, el lugar o la ciudad (`409 event_has_commitments`), ni eliminar un sector o bajar su cupo por debajo de lo ocupado.
- **Entradas:** una por asiento, con un código único y un QR. Se pueden descargar en PDF.
- **Ingreso a un evento:** cada entrada sirve **una sola vez**. Si se rechaza, el portero ve el motivo:
  - `invalid`: el código no existe;
  - `wrong_event`: la entrada es de otro evento;
  - `already_used`: la entrada ya se usó, junto con la hora del primer ingreso.
- **Sesión** (§21.1):
  - el login devuelve un **JWT** (HS256) con `sub`, `name`, `email`, `role`, `iat` y `exp`. La web lo envía como `Authorization: Bearer`; cada servicio lo valida por su cuenta. La web lee los claims solo para presentación;
  - **el token vive solo en memoria**: recargar la página pide ingresar de nuevo, y `?next=` devuelve a la ruta pedida;
  - un `401` en una petición con token cierra la sesión; un `401` del login es solo un error del formulario;
  - al salir se cancelan las consultas, se vacía la caché, se detienen los sondeos y las respuestas tardías de la sesión anterior se descartan.
- **Registro:** solo crea cuentas de **cliente**. Las de organizador y portero vienen de la semilla del backend.
- **Pagos simulados:** no hay dinero real. Una tarjeta terminada en `0000` siempre se rechaza.

---

## 2. Stack

| Capa | Tecnología |
|---|---|
| UI | React 19 |
| Lenguaje | TypeScript 7 (modo `strict`) |
| Build y servidor | Vite 8 |
| Estilos | Tailwind CSS 4 (plugin `@tailwindcss/vite`, sin `tailwind.config`) |
| Rutas | React Router 8 (`createBrowserRouter`, rutas `lazy`, `viewTransition`) |
| Datos del servidor | TanStack Query 5 |
| Formularios | React Hook Form + Zod (`@hookform/resolvers`) |
| QR | `qrcode.react` (genera el QR) y `qr-scanner` (lee el QR con la cámara) |
| Mocks de la API | MSW 3 (Mock Service Worker), solo en desarrollo |
| Tipografías | Bricolage Grotesque y Figtree, alojadas localmente con `@fontsource-variable` |
| Generación de marca | `opentype.js`, `sharp` y `png-to-ico` (solo en desarrollo) |
| Pruebas | Vitest 5 + Testing Library + jsdom, con los mismos handlers de MSW (`msw/node`) |
| Entorno | Node.js `>=22.22` (lo exige jsdom 31 para las pruebas; la app sola compila con `^20.19.0`) |

## 3. Comandos

| Comando | Descripción |
|---|---|
| `npm install` | Instala las dependencias |
| `npm run dev` | Servidor de desarrollo (con mocks por defecto) |
| `npm run build` | Revisa los tipos (`tsc -b`) y genera el build de producción en `dist/` |
| `npm run preview` | Sirve el build de producción |
| `npm test` | Ejecuta una vez las pruebas automáticas (Vitest + Testing Library + MSW en Node) |
| `npm run test:watch` | Ejecuta las pruebas en modo observación mientras se edita |
| `npm run brand` | Regenera el logo, los favicons, los íconos, el manifest y `logo-paths.ts` a partir de `theme.css` |

---

## 4. Arquitectura

```
src/
├── main.tsx                  Arranque: fuentes, estilos, MSW (si VITE_USE_MOCKS=true) y render
├── vite-env.d.ts             Tipos de las variables VITE_*
├── app/                      Armado de la aplicación (no contiene lógica de negocio)
│   ├── App.tsx               Providers: QueryClient → Session → Toast → Router
│   ├── router.tsx            ÚNICO lugar donde se declaran las rutas
│   ├── guards.tsx            <RequireRole roles={[...]}>: sin sesión → /ingresar, otro rol → /sin-acceso
│   ├── RootLayout.tsx        Progreso de navegación, scroll y barra de datos de prueba
│   ├── layouts/              AppLayout (público, cliente, organizador), DoorLayout (portería), header, footer
│   └── pages/                Páginas del sistema: 404, sin acceso, error, cargando, guía de marca (/marca, solo dev)
├── config/env.ts             ÚNICO lugar que lee import.meta.env
├── api/                      Comunicación con el backend
│   ├── http.ts               Cliente fetch: base URL, Bearer, timeout y ApiError con mensajes listos para mostrar
│   ├── types.ts              Contratos de la API (en inglés)
│   ├── auth.ts events.ts orders.ts tickets.ts checkin.ts    Un módulo por servicio
│   └── queries/              Hooks de React Query por servicio + keys.ts (claves de caché)
├── session/                  Sesión en memoria (useSyncExternalStore), SessionProvider, useSession y homeForRole
├── features/<funcionalidad>/ Vistas de cada área: pages/ (rutas), components/ (propios), schemas.ts (Zod)
│   ├── events/               Cartelera y detalle del evento
│   ├── auth/                 Ingresar y crear cuenta
│   ├── checkout/             Compra y resultado de la compra
│   ├── orders/               Mis compras
│   ├── tickets/              Mis entradas y detalle con QR
│   ├── organizer/            Panel, formulario de evento y ventas
│   └── checkin/              Portería: elegir evento y escanear
├── components/
│   ├── ui/                   Kit de UI sin lógica de negocio (ver §6)
│   └── brand/                Logo, logo-paths (generado) y Poster (cartel del evento)
├── lib/                      Utilidades puras: format (Bs y fechas), labels (textos de la API), jwt, storage, cn
├── mocks/                    API simulada (solo con VITE_USE_MOCKS=true; ver §8)
├── test/                     Setup de Vitest, servidor MSW (msw/node), renderApp, loginAs y recordRequests
│                             Las pruebas viven junto a su código: *.test.ts(x)
└── styles/theme.css          Fuente única del tema: colores, tipografía, animaciones y utilidades
```

### Capas y dependencias

```
pages ──► components de la feature ──► components/ui, components/brand
  │
  └──► api/queries (hooks) ──► api/<servicio>.ts ──► api/http.ts ──► fetch ──► Nginx /api
```

1. **Las páginas y los componentes nunca llaman a `fetch` ni a `api/<servicio>.ts` directamente:** usan los hooks de `api/queries/`.
2. **Una feature no importa archivos de otra feature.** Lo compartido se sube a `components/`, `lib/` o `api/`.
3. `app/` arma la aplicación (rutas, layouts y providers); las features no importan nada de `app/`.
4. `mocks/` no se importa desde ningún lado salvo `main.tsx` (por import dinámico) y `RootLayout` (barra de datos de prueba).
5. **Los nombres de la API van en inglés y los textos visibles en español.** Las traducciones de los valores de la API (`paid`, `concert`…) viven en `lib/labels.ts`.
6. Si un servicio real responde con otra forma, **se adapta en `api/<servicio>.ts`**, nunca en los componentes.

### Cómo agregar una vista

1. Crear la página en `src/features/<feature>/pages/NombrePage.tsx` (named export).
2. Registrarla en `src/app/router.tsx` con `lazy: page(() => import(...), 'NombrePage')`, dentro del `RequireRole` que corresponda.
3. Si necesita datos nuevos: tipo en `api/types.ts` → función en `api/<servicio>.ts` → hook en `api/queries/<servicio>.ts` → handler en `mocks/handlers/<servicio>.ts`.
4. Si la vista agrega un enlace de navegación, actualizar `app/layouts/nav-items.ts`.

---

## 5. Rutas

| Ruta | Acceso | Vista |
|---|---|---|
| `/` | público | Cartelera: evento destacado, búsqueda, filtros por categoría y ciudad |
| `/eventos/:eventId` | público | Detalle del evento: sectores, precios, cupo y botón de compra |
| `/ingresar` | público | Ingresar (acepta `?next=` para volver a la página que pidió sesión) |
| `/registro` | público | Crear cuenta |
| `/comprar/:eventId` | cliente | Compra: sector, cantidad (1 a 6), tarjeta y progreso del pago |
| `/compras/:orderId` | cliente | Resultado de la compra: pagada, rechazada o agotada |
| `/mis-compras` | cliente | Historial de compras |
| `/mis-entradas` | cliente | Entradas con QR |
| `/mis-entradas/:ticketId` | cliente | Entrada a pantalla completa con QR y descarga del PDF |
| `/organizador` | organizador | Panel con ventas e ingresos de sus eventos |
| `/organizador/eventos/nuevo` | organizador | Crear evento |
| `/organizador/eventos/:eventId` | organizador | Ventas e ingresos de un evento |
| `/organizador/eventos/:eventId/editar` | organizador | Editar evento |
| `/porteria` | portero | Elegir el evento en el que se trabaja |
| `/porteria/:eventId` | portero | Escanear o escribir el código y ver el resultado |
| `/sin-acceso` | — | La cuenta no tiene el rol necesario |
| `/marca` | solo desarrollo | Guía visual de colores y tipografía |
| `*` | — | 404 |

---

## 6. Kit de UI (`src/components/ui`)

Usar siempre estos componentes antes de crear uno nuevo.

| Componente | Uso |
|---|---|
| `Button` y `ButtonLink` | Variantes `primary` (celeste, acción principal), `brand` (azul), `secondary`, `ghost` y `danger`; tamaños `sm`, `md` y `lg`; `loading` |
| `Field` + `Input` / `Select` / `Textarea` | Campo con etiqueta, ayuda y error (`describedBy(id, hint, error)` para `aria-describedby`) |
| `Badge` | Estado o etiqueta; tonos `neutral`, `brand`, `accent`, `success`, `warning`, `danger` e `info`; `dot` |
| `Skeleton` | Bloque animado mientras carga |
| `EmptyState` / `ErrorState` | Lista vacía (invita a actuar) y error de carga (con reintento) |
| `Dialog` | Modal nativo (`<dialog>`) para confirmar acciones |
| `useToast()` | Aviso breve que confirma una acción: `show({ title, description, tone })` |
| `Stepper` | Progreso por pasos de un proceso secuencial (la compra) |
| `Stat` | Cifra destacada con etiqueta (dentro de un `<dl>`) |
| `PageHeader` y `BackLink` | Título de página con descripción, acciones y enlace de regreso |
| `Spinner` | Indicador de carga en línea |

Marca (`src/components/brand`):

| Componente | Uso |
|---|---|
| `Logo` | Variantes `color`, `inverse` y `white`; `iconOnly`; `title=""` si es decorativo |
| `Poster` | Cartel del evento: muestra `imageUrl` o, si no hay, dibuja un cartel tipográfico con los colores y el motivo de su categoría. Acepta `transitionName` para la animación tarjeta → detalle |

---

## 7. Conexión con el backend

### Variables de entorno

Se definen en `.env.local` (no se sube; ver `.env.example`).

| Variable | Por defecto | Uso |
|---|---|---|
| `VITE_API_URL` | `/api` | URL base de la API. En el servidor, Nginx sirve la web y enruta `/api/<servicio>` |
| `VITE_USE_MOCKS` | `true` | `true` simula la API en el navegador; `false` usa el backend real |
| `VITE_API_TIMEOUT_MS` | `8000` | Tiempo máximo de espera de cada petición |
| `VITE_DEV_PROXY_TARGET` | — | Solo en desarrollo sin mocks: Nginx local al que Vite reenvía `/api` |

**Para conectar el backend real:** `VITE_USE_MOCKS=false` y `VITE_DEV_PROXY_TARGET` con la dirección de Nginx. No hay que tocar componentes.

### Contrato de la API

**Fuente de verdad: [`docs/contrato-api.md`](docs/contrato-api.md) (v1.2, acordado con el backend).** Sus §20 y §21 son normativas y prevalecen sobre los ejemplos anteriores; la §21 manda sobre la §20. Ante cualquier duda de forma o semántica, manda ese documento, no esta tabla.

Todas las rutas van bajo `VITE_API_URL`. Los errores tienen la forma `{ "error": { "code": "...", "message": "..." } }` y el `message` se muestra tal cual al usuario.

| Servicio | Método y ruta | Auth | Respuesta |
|---|---|---|---|
| auth | `POST /auth/register` `{name, email, password}` (rol siempre `customer`) | — | `AuthResponse` |
| auth | `POST /auth/login` `{email, password}` | — | `AuthResponse` (`token` y `user`) |
| events | `GET /events?status=published&q=&category=&city=` | — | `EventItem[]` |
| events | `GET /events/:id` | opcional | `EventItem` |
| events | `GET /events/mine` | organizador | `EventItem[]` (todos los estados) |
| events | `POST /events` · `PUT /events/:id` con `EventInput` | organizador | `EventItem` |
| events | `PATCH /events/:id/status` `{status}` | organizador | `EventItem` |
| orders | `POST /orders` `{eventId, sectorId, quantity, card}` + header `Idempotency-Key` | cliente | `Order` (`201`, `200` o `202`) |
| orders | `GET /orders/mine` · `GET /orders/:id` | cliente | `Order[]` · `Order` |
| orders | `GET /orders/stats` · `GET /orders/stats?eventId=` | organizador | `SalesStats[]` · `SalesStats` |
| tickets | `GET /tickets/mine` · `GET /tickets/:id` | cliente | `Ticket[]` · `Ticket` |
| tickets | `GET /tickets/:id/pdf` | cliente | `application/pdf` |
| checkin | `POST /checkin` `{code, eventId}` | portero | `CheckinResult` (`allowed` o `rejected` con `reason`) |
| checkin | `GET /checkin/events/:id/stats` | portero u organizador | `CheckinStats` |

Los tipos completos están en `src/api/types.ts`. `payments` y `notifications` son internos: la web nunca los llama; los coordina `orders`.

**Fuera de esta etapa** (según el contrato): PDF/QR, correo, gateway e infraestructura. Sigue pendiente acordar la subida de imágenes de eventos: hoy `imageUrl` se envía como data URL.

**Nginx** no vive en este repo: es el gateway compartido de todos los servicios y va en su propio proyecto (`nginx-entradas-ya`). La guía está en [`docs/guia-nginx.md`](docs/guia-nginx.md).

---

## 8. Mocks (API simulada)

Con `VITE_USE_MOCKS=true`, **MSW** intercepta en el navegador las peticiones a `VITE_API_URL` y responde como lo haría el backend. El código de la app hace exactamente las mismas peticiones en los dos modos.

- `mocks/data/*.json`: datos de prueba (usuarios, eventos, órdenes, entradas e ingresos). Las fechas de los eventos se definen con `dayOffset` relativo a hoy, así siempre hay eventos vigentes y uno **hoy** para probar la portería.
- `mocks/db.ts`: estado en memoria que se guarda en `localStorage` (solo los datos de prueba, **nunca** la sesión). Las compras, los eventos creados y los ingresos persisten al recargar.
- `mocks/order-processor.ts`: máquina de estados de la compra: reserva → pago → confirmación → emisión → correo, en segundo plano, con idempotencia por usuario + `Idempotency-Key`.
- `mocks/handlers/<servicio>.ts`: endpoints con las reglas de negocio (cupos, “Agotado”, tarjeta `0000` rechazada, QR de un solo uso, permisos por rol) y latencia realista.
- **Barra “Datos de prueba”** (esquina inferior izquierda):
  - entrar como cliente, organizador o portero con un clic;
  - activar escenarios de falla deliberados:
    - `slowProcessing`: el POST responde `202` y hay que sondear;
    - `paymentTimeout`: el pago queda incierto (`recovery_required`);
    - `ticketIssuanceFails`: pago aprobado sin entradas emitidas;
    - `releaseFails`: pago rechazado con la liberación de cupos pendiente;
    - `mailDown`: correo caído;
  - restablecer los datos.
- `?demo=customer|organizer|doorman` en cualquier URL inicia sesión con ese rol (para demos y capturas).
- `?code=EY-XXXX-XXXX` en `/porteria/:eventId` valida ese código al cargar (solo con mocks; para demos y capturas del resultado).

### Cuentas de prueba

Contraseña de todas las cuentas: `entradas123`.

| Rol | Correo |
|---|---|
| Cliente | `cliente@entradasya.bo` |
| Organizador | `organizador@entradasya.bo` |
| Portero | `portero@entradasya.bo` |

Órdenes demo de `cliente@` para ver cada estado de §21.3 en `/compras/:id`. Están congeladas: no avanzan solas.

| ID | Estado |
|---|---|
| `o-demo-reservando` | Reservando cupo |
| `o-demo-pago-pendiente` | Esperando el pago |
| `o-demo-agotado` | Agotado |
| `o-demo-rechazado` | Pago rechazado, cupo liberado |
| `o-demo-liberacion-pendiente` | Pago rechazado, liberación pendiente |
| `o-demo-pago-incierto` | Pago incierto (no volver a pagar) |
| `o-demo-emitiendo` | Pago aprobado, preparando entradas |
| `o-demo-emision-fallida` | Pago aprobado, entradas por recuperar |
| `o-demo-lista` | Compra lista, con entradas |

Códigos útiles en la portería (evento de hoy, “Jazz en el patio”):
- `EY-JP7K-Q9XD`: válido;
- `EY-JP5V-2NCX`: ya usado;
- `EY-TA4F-8HZC`: de otro evento.

### Capturas automáticas

En WSL, Chrome headless de Windows **no** puede esperar en tiempo real con `--timeout` ni `--virtual-time-budget`, porque congelan las peticiones asíncronas. Para capturar una ruta:

1. Levantar `npx vite --port 5174`.
2. Levantar `python3 scripts/screenshot-server.py`.
3. Ejecutar `scripts/screenshot.sh "/ruta?demo=customer" salida.png 1280 1600 5000`.

---

## 9. Tema

Hay **un solo tema**. Todo se deriva de dos colores declarados en `src/styles/theme.css`:

| Rol | Color | Variable |
|---|---|---|
| **Primario** | `#0B2D91` (azul) | `--brand-primary` |
| **Complementario** | `#06B6D4` (celeste) | `--brand-complement` |

Las escalas, los pasteles y los grises se calculan con OKLCH relativo. La paleta por defecto de Tailwind está desactivada (`--color-*: initial`), así que `bg-red-500` o `text-slate-700` **no existen**.

| Grupo | Tokens (`bg-*`, `text-*`, `border-*`…) | Uso |
|---|---|---|
| Primario | `primary`, `primary-50` … `primary-950` | Identidad, títulos, fondos de marca |
| Complementario | `complement`, `complement-50` … `complement-950` | Acción principal y acentos puntuales |
| Pasteles | `primary-pastel-100/200/300`, `complement-pastel-100/200/300` | Fondos suaves, etiquetas, elementos seleccionados |
| Neutros | `white`, `gray-50` … `gray-950`, `black` | Texto, bordes y superficies |
| Estados | `success`, `warning`, `danger`, `info` (y su versión `-soft`) | Mensajes y validaciones |
| Alias | `bg`, `surface`, `fg`, `fg-muted`, `line`, `link`, `accent`, `focus` | **Uso preferente en componentes** |
| Texto sobre marca | `on-primary`, `on-accent` | Texto encima de `primary` y de `accent` |

| Elemento | Clases | Contraste |
|---|---|---|
| Botón principal | `bg-accent text-on-accent` | 7.3:1 |
| Botón de marca | `bg-primary text-on-primary` | 11.7:1 |
| Enlace | `text-link` | 5.7:1 |
| Foco sobre `primary` | `focus-visible:outline-accent` | 4.8:1 |

El texto blanco sobre el celeste da 2.4:1 y **no se usa**.

**Para cambiar la marca:**
1. Editar las dos variables.
2. Ejecutar `npm run brand`.
3. Actualizar `<meta name="theme-color">` en `index.html`.

## 10. Tipografía

| Rol | Familia | Clase | Pesos |
|---|---|---|---|
| Títulos, cifras y carteles | Bricolage Grotesque | `font-display` | 700, 800 |
| Texto e interfaz | Figtree (por defecto) | `font-sans` | 400, 500, 600 |

**Escala** (la de Tailwind está desactivada):

| Clase | Tamaño |
|---|---|
| `text-xs` | 12 px |
| `text-sm` | 14 px |
| `text-base` | 16 px |
| `text-lg` | 18 px |
| `text-xl` | 21 px |
| `text-2xl` | 24 px |
| `text-3xl` | 36 px |
| `text-4xl` | 48 px |
| `text-5xl` | 60 px |
| `text-6xl` | 72 px |

Cada tamaño trae su interlineado. `h1`–`h4` ya usan `font-display` 800. Los párrafos van con líneas de menos de 80 caracteres (`max-w-[60ch]`).

## 11. Movimiento

Las animaciones están en `theme.css` y **todas** se anulan con `prefers-reduced-motion`.

| Utilidad | Uso |
|---|---|
| `animate-rise` | Entrada orquestada **una sola vez** por pantalla (el hero de la cartelera, el resultado de una compra) |
| `animate-pop` | Algo que aparece por una acción: menú, diálogo, paso completado |
| `animate-stamp` | Sello del resultado en la portería |
| `animate-fade` / `animate-slide-up` | Mensajes y avisos |
| `skeleton` / `Skeleton` | Carga |
| `viewTransition` en `Link` / `navigate` | Transición entre rutas; el cartel del evento usa `transitionName` para viajar de la tarjeta al detalle |
| `ticket-notches` / `perforation` | Forma de entrada (muescas laterales y línea troquelada) |

Reglas:
- El movimiento responde a una acción o marca **un** momento por pantalla.
- No se animan secciones al hacer scroll ni se ponen transiciones de hover en todas las tarjetas.
- Para retrasos escalonados se usa `style={{ animationDelay: '120ms' }}`, en un máximo de 4 elementos.

---

## 12. Reglas

### Dependencias
- La app no depende de recursos en línea: nada de CDN, Google Fonts ni `<link>`, `<script>` o `@import` a URLs externas. Las imágenes de los eventos de prueba se dibujan con `Poster`, sin fotos externas.
- Las librerías, fuentes e íconos se instalan con npm o se guardan en el repositorio.

### Arquitectura
- Seguir las capas de §4. Las rutas solo se declaran en `app/router.tsx`, las variables de entorno solo se leen en `config/env.ts` y los textos de los valores de la API solo se traducen en `lib/labels.ts`.
- Cada consulta de datos es un hook de `api/queries/`, con su clave en `api/queries/keys.ts`. Después de una mutación se invalidan las claves afectadas.
- Toda pantalla con datos maneja tres estados: carga (`Skeleton`), error (`ErrorState` con reintento) y vacío (`EmptyState` con una acción).

### Estilos
- Solo tokens del tema: nunca hex, `rgb()` u `oklch()` en los componentes. Si falta un color, se agrega en `theme.css`.
- Preferir los alias (`fg`, `surface`, `accent`…). El texto sobre `accent` siempre va en `on-accent`.
- No crear temas ni hojas de estilo nuevas: los estilos van con utilidades de Tailwind.
- Para valores dinámicos se usan variables del tema: `style={{ color: 'var(--color-primary)' }}`.

### Código
- TypeScript estricto, sin `any`. Las props se tipan con una `interface` junto al componente.
- Componentes funcionales en PascalCase, un componente por archivo y named exports (la única excepción es `App`).
- Los formularios usan React Hook Form con un esquema Zod en `features/<x>/schemas.ts`. Los mensajes de validación van en español y dicen cómo corregir el dato.
- No editar archivos generados: `components/brand/logo-paths.ts`, `src/assets/brand/*`, `public/*` y `public/mockServiceWorker.js`.

### Diseño
- Para cualquier interfaz nueva se usa el skill **`frontend-design`** (activado en `.claude/settings.json`).
- El azul es la base y el celeste se reserva para **la** acción principal de cada pantalla.
- El vocabulario visual sale del rubro: entradas con muescas y troquel, carteles tipográficos y el sello de la portería.
- Un solo elemento memorable por pantalla; el resto, sobrio.
- Bordes redondeados según la jerarquía: botones `rounded-full`, paneles `rounded-2xl` y campos `rounded-lg`.
- Evitar los recursos genéricos:
  - etiquetas en mayúsculas con mucho espaciado sobre cada título;
  - tarjetas idénticas con la misma sombra gris;
  - gradientes decorativos;
  - `→` al final de los botones;
  - numeración 01/02/03 si el contenido no es una secuencia;
  - textos de relleno unidos con `·`.

### Textos de interfaz
- Voz activa y verbos concretos: “Comprar entradas”, “Elegir sector”, “Pagar Bs 520”, “Registrar ingreso”. Nunca “Enviar” ni “Continuar” a secas.
- Una acción conserva su nombre en todo el flujo: el botón “Pagar” lleva a “Pago confirmado”.
- Los errores explican qué pasó y cómo resolverlo, sin disculpas. Las pantallas vacías invitan a actuar.

### Accesibilidad
- Responsive desde 360 px de ancho.
- Foco visible y contraste AA (4.5:1 para texto, 3:1 para elementos de UI).
- Todo control tiene etiqueta, y los resultados dinámicos (el resultado de la portería, los errores) usan `role="status"` o `role="alert"`.
- `alt` en las imágenes con contenido y `alt=""` en las decorativas.

### Git
- Rama principal: `main`.
- Mensajes con el formato Conventional Commits: `feat:`, `fix:`, `style:`, `refactor:`, `docs:`, `chore:`.
- No se suben `node_modules/`, `dist/`, `.env*` (salvo `.env.example`) ni `.claude/settings.local.json`.
- Ejecutar `npm run build` sin errores antes de cada push.

## 13. Definición de terminado

Un cambio está terminado cuando:

1. `npm run build` termina sin errores de tipos ni de compilación.
2. `npm test` en verde.
3. La vista funciona con mocks en sus estados de carga, error, vacío y con datos.
4. Si hay cambios visuales, se revisaron en escritorio (1280 px) y en móvil (390 px).
5. No hay colores escritos a mano ni URLs externas en `src/` (salvo `theme.css` y los datos de `mocks/`).
6. Si cambió algo de esta guía (rutas, contrato de API, tokens, reglas), este archivo se actualizó en el mismo commit.
