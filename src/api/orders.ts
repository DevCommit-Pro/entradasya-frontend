import { request, requestWithStatus } from './http'
import type { CreateOrderHttpStatus, CreateOrderInput, CreateOrderResult, Order, SalesStats } from './types'

function toCreateStatus(status: number): CreateOrderHttpStatus {
  return status === 200 || status === 202 ? status : 201
}

/**
 * Servicio orders: compras e historial. Orquesta events → payments → tickets → notifications
 * en el backend; la web crea la orden (con `Idempotency-Key`) y consulta su estado.
 */
export const ordersApi = {
  /**
   * Crea la compra o recupera la del mismo intento. Repetir con la misma clave
   * nunca cobra dos veces: 201 nueva y terminada, 200 repetición terminada,
   * 202 todavía en proceso (consultar con `get`).
   */
  create: async (input: CreateOrderInput, idempotencyKey: string): Promise<CreateOrderResult> => {
    const { data, status } = await requestWithStatus<Order>('/orders', {
      method: 'POST',
      body: input,
      headers: { 'Idempotency-Key': idempotencyKey },
    })
    return { order: data, httpStatus: toCreateStatus(status) }
  },

  /** Estado actual de una orden. Nunca reejecuta la compra. */
  get: (id: string, signal?: AbortSignal) => request<Order>(`/orders/${id}`, { signal }),

  mine: (signal?: AbortSignal) => request<Order[]>('/orders/mine', { signal }),

  /** Ventas e ingresos de los eventos del organizador. */
  stats: (signal?: AbortSignal) => request<SalesStats[]>('/orders/stats', { signal }),

  /** Ventas e ingresos de un evento. */
  eventStats: (eventId: string, signal?: AbortSignal) =>
    request<SalesStats>('/orders/stats', { query: { eventId }, signal }),
}
