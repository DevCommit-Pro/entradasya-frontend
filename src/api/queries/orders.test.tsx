import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { delay, getResponse, http } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { api } from '../../mocks/handlers/utils'
import { SessionProvider } from '../../session/SessionProvider'
import { endSession, getSessionSnapshot } from '../../session/session-store'
import { recordRequests } from '../../test/network'
import { createTestQueryClient } from '../../test/render'
import { handlers, server } from '../../test/server'
import { loginAs } from '../../test/session'
import { queryKeys } from './keys'
import { ORDER_POLL_INTERVAL_MS, useOrder } from './orders'

/**
 * `useOrder` con sondeo, sin router: la pantalla sigue montada al cerrar la
 * sesión, así se prueba que el corte lo hace la sesión y no la redirección.
 */

const ORDER_ID = 'o-demo-reservando'

function setup() {
  const queryClient = createTestQueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>{children}</SessionProvider>
    </QueryClientProvider>
  )
  const hook = renderHook(() => useOrder(ORDER_ID, { poll: true }), { wrapper })
  return { queryClient, ...hook }
}

describe('useOrder: sondeo y cierre de sesión (§21.1, §21.4)', () => {
  it('cerrar sesión con la pantalla montada detiene el sondeo: ningún GET /orders/:id después', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    loginAs('customer')
    const net = recordRequests()
    const { result } = setup()

    await waitFor(() => expect(result.current.data?.id).toBe(ORDER_ID), { timeout: 5_000 })
    await vi.advanceTimersByTimeAsync(ORDER_POLL_INTERVAL_MS * 2 + 500)
    expect(net.count('GET', `/orders/${ORDER_ID}`)).toBeGreaterThanOrEqual(2)
    expect(result.current.isPolling).toBe(true)

    act(() => endSession('signed_out'))
    const signedOutAt = performance.now()

    await vi.advanceTimersByTimeAsync(ORDER_POLL_INTERVAL_MS * 6)
    expect(net.filter('GET', `/orders/${ORDER_ID}`).filter((r) => r.at >= signedOutAt)).toHaveLength(0)
    expect(result.current.isPolling).toBe(false)
    expect(result.current.data).toBeUndefined()
  })

  it('una respuesta que llega después de cerrar sesión se descarta y no repuebla la caché de la sesión nueva', async () => {
    loginAs('customer', 'u-cli-1')
    let released: (() => void) | undefined
    const gate = new Promise<void>((resolve) => (released = resolve))
    // Primera consulta lenta: queda en vuelo mientras cambia la sesión.
    server.use(
      http.get(
        api(`/orders/${ORDER_ID}`),
        async ({ request }) => {
          await gate
          await delay(10)
          return getResponse(handlers, request.clone())
        },
        { once: true },
      ),
    )
    const net = recordRequests()
    const { result, queryClient } = setup()
    await waitFor(() => expect(net.count('GET', `/orders/${ORDER_ID}`)).toBe(1))

    // Sale y entra otra persona antes de que llegue la respuesta.
    act(() => endSession('signed_out'))
    act(() => {
      loginAs('customer', 'u-cli-2')
    })
    const epoch = getSessionSnapshot().epoch
    released!()

    await waitFor(() => expect(result.current.error).not.toBeNull(), { timeout: 5_000 })
    // La sesión nueva no ve la orden de la anterior: el servidor ahora responde 404 a u-cli-2.
    expect(result.current.data).toBeUndefined()
    expect(queryClient.getQueryData(queryKeys.orders.detail(ORDER_ID))).toBeUndefined()
    expect(getSessionSnapshot().epoch).toBe(epoch)
    expect(getSessionSnapshot().user?.id).toBe('u-cli-2')
  })
})
