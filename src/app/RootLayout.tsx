import { lazy, Suspense } from 'react'
import { Outlet, ScrollRestoration } from 'react-router'
import { env } from '../config/env'
import { NavigationProgress } from './layouts/NavigationProgress'

const DevToolbar = env.useMocks
  ? lazy(() => import('../mocks/DevToolbar').then((m) => ({ default: m.DevToolbar })))
  : null

/** Raíz de todas las rutas: progreso de navegación, scroll y barra de datos de prueba. */
export function RootLayout() {
  return (
    <>
      <NavigationProgress />
      <Outlet />
      <ScrollRestoration />
      {DevToolbar && (
        <Suspense fallback={null}>
          <DevToolbar />
        </Suspense>
      )}
    </>
  )
}
