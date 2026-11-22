import type { ComponentType } from 'react'
import { createBrowserRouter, type RouteObject } from 'react-router'
import { env } from '../config/env'
import { RequireRole } from './guards'
import { AppLayout } from './layouts/AppLayout'
import { DoorLayout } from './layouts/DoorLayout'
import { NotFoundPage } from './pages/NotFoundPage'
import { PageLoader } from './pages/PageLoader'
import { RootLayout } from './RootLayout'
import { RouteErrorPage } from './pages/RouteErrorPage'

function page<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return async () => ({ Component: (await load())[name] })
}

/**
 * Todas las rutas de la app. Cada página se carga bajo demanda (code splitting).
 * Para agregar una vista: crear la página en `features/<x>/pages/` y registrarla aquí.
 * Se exportan aparte del router para que las pruebas las monten en un `createMemoryRouter`.
 */
export const routes: RouteObject[] = [
  {
    Component: RootLayout,
    HydrateFallback: PageLoader,
    errorElement: <RouteErrorPage />,
    children: [
      {
        Component: AppLayout,
        children: [
          // Público
          { index: true, lazy: page(() => import('../features/events/pages/BillboardPage'), 'BillboardPage') },
          { path: 'eventos/:eventId', lazy: page(() => import('../features/events/pages/EventDetailPage'), 'EventDetailPage') },
          { path: 'ingresar', lazy: page(() => import('../features/auth/pages/LoginPage'), 'LoginPage') },
          { path: 'registro', lazy: page(() => import('../features/auth/pages/RegisterPage'), 'RegisterPage') },

          // Cliente
          {
            element: <RequireRole roles={['customer']} />,
            children: [
              { path: 'comprar/:eventId', lazy: page(() => import('../features/checkout/pages/CheckoutPage'), 'CheckoutPage') },
              { path: 'compras/:orderId', lazy: page(() => import('../features/checkout/pages/OrderResultPage'), 'OrderResultPage') },
              { path: 'mis-compras', lazy: page(() => import('../features/orders/pages/MyOrdersPage'), 'MyOrdersPage') },
              { path: 'mis-entradas', lazy: page(() => import('../features/tickets/pages/MyTicketsPage'), 'MyTicketsPage') },
              { path: 'mis-entradas/:ticketId', lazy: page(() => import('../features/tickets/pages/TicketDetailPage'), 'TicketDetailPage') },
            ],
          },

          // Organizador
          {
            path: 'organizador',
            element: <RequireRole roles={['organizer']} />,
            children: [
              { index: true, lazy: page(() => import('../features/organizer/pages/OrganizerDashboardPage'), 'OrganizerDashboardPage') },
              { path: 'eventos/nuevo', lazy: page(() => import('../features/organizer/pages/EventFormPage'), 'EventFormPage') },
              { path: 'eventos/:eventId', lazy: page(() => import('../features/organizer/pages/OrganizerEventPage'), 'OrganizerEventPage') },
              { path: 'eventos/:eventId/editar', lazy: page(() => import('../features/organizer/pages/EventFormPage'), 'EventFormPage') },
            ],
          },

          // Sistema
          { path: 'sin-acceso', lazy: page(() => import('./pages/ForbiddenPage'), 'ForbiddenPage') },
          ...(env.isDev ? [{ path: 'marca', lazy: page(() => import('./pages/BrandGuidePage'), 'BrandGuidePage') }] : []),
          { path: '*', Component: NotFoundPage },
        ],
      },

      // Portero: layout propio, a pantalla completa
      {
        path: 'porteria',
        element: <RequireRole roles={['doorman']} />,
        children: [
          {
            Component: DoorLayout,
            children: [
              { index: true, lazy: page(() => import('../features/checkin/pages/DoorEventsPage'), 'DoorEventsPage') },
              { path: ':eventId', lazy: page(() => import('../features/checkin/pages/DoorScannerPage'), 'DoorScannerPage') },
            ],
          },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
