import { hashKey, useMutation, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../../session/useSession'
import { isApiError } from '../http'
import { ordersApi } from '../orders'
import type { CreateOrderInput, Order } from '../types'
import { queryKeys } from './keys'

/** Cada cuánto se consulta una orden en proceso (§20.1). */
export const ORDER_POLL_INTERVAL_MS = 2_000
/** Tras este tiempo se deja de sondear y se ofrece “Consultar estado” (§21.4). */
export const ORDER_POLL_WINDOW_MS = 30_000

export function useMyOrders() {
  return useQuery({
    queryKey: queryKeys.orders.mine,
    queryFn: ({ signal }) => ordersApi.mine(signal),
  })
}

/** Error de red, tiempo agotado o 5xx: no dice nada sobre el resultado de la compra. */
function isTransientError(error: unknown): boolean {
  return isApiError(error) && (error.status === 0 || error.status >= 500)
}

/** 403 o 404: la orden no es visible para esta sesión; se deja de consultar. */
function isFinalError(error: unknown): boolean {
  return isApiError(error) && (error.status === 403 || error.status === 404)
}

export interface UseOrderOptions {
  /** Consulta cada 2 s mientras `processingStatus !== 'completed'`, durante 30 s como máximo. */
  poll?: boolean
}

export type UseOrderResult = UseQueryResult<Order, Error> & {
  /** true mientras se está sondeando la orden. */
  isPolling: boolean
  /** Pasaron 30 s sin que la orden terminara: mostrar “Consultar estado”. */
  pollingExpired: boolean
  /**
   * Último error de red o 5xx al actualizar una orden ya cargada. Los datos
   * anteriores se conservan; no significa que la compra se haya rechazado.
   */
  refreshError: Error | null
  /** Consulta la orden una vez (GET, nunca vuelve a comprar) y reinicia la ventana de 30 s. */
  checkAgain: () => Promise<void>
}

interface PollWindow {
  id: string | undefined
  startedAt: number
  expired: boolean
}

/**
 * Detalle de una orden. Con `poll`, la consulta cada 2 s (sin solapar
 * peticiones) mientras no esté `completed`; se detiene a los 30 s, al
 * desmontar, al cerrar sesión o ante un 403/404. Ante un 5xx o un error de red
 * conserva el último estado conocido y lo informa en `refreshError`.
 */
export function useOrder(id: string | undefined, { poll = false }: UseOrderOptions = {}): UseOrderResult {
  const queryClient = useQueryClient()
  const { isAuthenticated } = useSession()
  const [refreshError, setRefreshError] = useState<Error | null>(null)
  const [pollWindow, setPollWindow] = useState<PollWindow>(() => ({ id, startedAt: Date.now(), expired: false }))

  // Otra orden en el mismo componente: ventana nueva.
  if (pollWindow.id !== id) {
    setPollWindow({ id, startedAt: Date.now(), expired: false })
    setRefreshError(null)
  }

  const queryKey = queryKeys.orders.detail(id ?? '')

  const query = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      try {
        const order = await ordersApi.get(id!, signal)
        setRefreshError(null)
        return order
      } catch (error) {
        const previous = queryClient.getQueryData<Order>(queryKey)
        if (previous && isTransientError(error)) {
          setRefreshError(error as Error)
          return previous
        }
        throw error
      }
    },
    enabled: Boolean(id) && isAuthenticated,
    refetchInterval: (q) => {
      const order = q.state.data
      if (!poll || pollWindow.expired || !order || order.processingStatus === 'completed') return false
      if (isFinalError(q.state.error)) return false
      return ORDER_POLL_INTERVAL_MS
    },
  })

  const unfinished = query.data !== undefined && query.data.processingStatus !== 'completed'
  const stopped = isFinalError(query.error)
  const watching = poll && unfinished && !stopped && isAuthenticated

  useEffect(() => {
    if (!watching || pollWindow.expired) return
    const remaining = pollWindow.startedAt + ORDER_POLL_WINDOW_MS - Date.now()
    const timer = setTimeout(
      () => setPollWindow((current) => (current.id === id ? { ...current, expired: true } : current)),
      Math.max(0, remaining),
    )
    return () => clearTimeout(timer)
  }, [watching, pollWindow, id])

  const { refetch } = query
  const checkAgain = useCallback(async () => {
    setPollWindow({ id, startedAt: Date.now(), expired: false })
    await refetch()
  }, [id, refetch])

  return {
    ...query,
    isPolling: watching && !pollWindow.expired,
    pollingExpired: watching && pollWindow.expired,
    refreshError,
    checkAgain,
  }
}

export interface CreateOrderVariables {
  input: CreateOrderInput
  /**
   * Clave del intento de compra (`crypto.randomUUID()` al confirmar). Se reutiliza
   * en los reintentos del mismo intento; una compra nueva usa otra.
   */
  idempotencyKey: string
}

/**
 * Crea la compra con su `Idempotency-Key`. Devuelve `{ order, httpStatus }`:
 * 201 nueva y terminada, 200 repetición terminada, 202 en proceso (sondear con
 * `useOrder(id, { poll: true })`). Deja la orden en caché y refresca cupos,
 * órdenes y entradas.
 */
export function useCreateOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ input, idempotencyKey }: CreateOrderVariables) => ordersApi.create(input, idempotencyKey),
    retry: false,
    onSuccess: ({ order }) => {
      const detailKey = queryKeys.orders.detail(order.id)
      queryClient.setQueryData(detailKey, order)
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.tickets.all })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.orders.all,
        predicate: (q) => q.queryHash !== hashKey(detailKey),
      })
    },
  })
}

/** Ventas e ingresos de todos los eventos del organizador. */
export function useSalesStats() {
  return useQuery({
    queryKey: queryKeys.orders.stats,
    queryFn: ({ signal }) => ordersApi.stats(signal),
  })
}

/** Ventas e ingresos de un evento. */
export function useEventSales(eventId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.orders.eventStats(eventId ?? ''),
    queryFn: ({ signal }) => ordersApi.eventStats(eventId!, signal),
    enabled: Boolean(eventId),
  })
}
