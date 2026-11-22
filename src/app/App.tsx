import { CancelledError, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router/dom'
import { isApiError } from '../api/http'
import { ToastProvider } from '../components/ui/ToastProvider'
import { SessionProvider } from '../session/SessionProvider'
import { router } from './router'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Reintenta una vez los errores de red o de servidor; nunca los 4xx ni las respuestas
      // descartadas por un cambio de sesión.
      retry: (failureCount, error) =>
        failureCount < 1 &&
        !(error instanceof CancelledError) &&
        !(isApiError(error) && error.status >= 400 && error.status < 500),
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </SessionProvider>
    </QueryClientProvider>
  )
}
