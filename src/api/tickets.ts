import { request, requestBlob } from './http'
import type { Ticket } from './types'

/** Servicio tickets: entradas emitidas, QR y PDF. */
export const ticketsApi = {
  mine: (signal?: AbortSignal) => request<Ticket[]>('/tickets/mine', { signal }),

  get: (id: string, signal?: AbortSignal) => request<Ticket>(`/tickets/${id}`, { signal }),

  pdf: (id: string) => requestBlob(`/tickets/${id}/pdf`),
}
