import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, type RenderResult } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { createMemoryRouter, type Location } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { routes } from '../app/router'
import { ToastProvider } from '../components/ui/ToastProvider'
import { SessionProvider } from '../session/SessionProvider'

export interface RenderAppResult extends RenderResult {
  router: ReturnType<typeof createMemoryRouter>
  queryClient: QueryClient
  user: UserEvent
  /** Ubicación actual del router en memoria. */
  location: () => Location
}

/** QueryClient nuevo por prueba: sin reintentos ni caché compartida. */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        refetchOnWindowFocus: false,
        staleTime: 30_000,
        gcTime: Infinity,
      },
      mutations: { retry: false },
    },
  })
}

/**
 * Monta la app completa (las rutas reales de `app/router.tsx`) en un router en
 * memoria, con los mismos providers que `App.tsx`: QueryClient → Session → Toast → Router.
 */
export function renderApp(path: string, { advanceTimers }: { advanceTimers?: (ms: number) => unknown } = {}): RenderAppResult {
  const queryClient = createTestQueryClient()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const user = userEvent.setup(advanceTimers ? { advanceTimers } : {})

  const result = render(
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </SessionProvider>
    </QueryClientProvider>,
  )

  return { ...result, router, queryClient, user, location: () => router.state.location }
}
