import { request } from './http'
import type { EventFilters, EventInput, EventItem, EventStatus } from './types'

/** Servicio events: catálogo, sectores y cupos. */
export const eventsApi = {
  /** Cartelera: solo eventos publicados y futuros. */
  list: (filters: EventFilters = {}, signal?: AbortSignal) =>
    request<EventItem[]>('/events', { query: { status: 'published', ...filters }, signal, auth: false }),

  get: (id: string, signal?: AbortSignal) => request<EventItem>(`/events/${id}`, { signal }),

  /** Eventos del organizador con sesión, en cualquier estado. */
  mine: (signal?: AbortSignal) => request<EventItem[]>('/events/mine', { signal }),

  create: (input: EventInput) => request<EventItem>('/events', { method: 'POST', body: input }),

  update: (id: string, input: EventInput) => request<EventItem>(`/events/${id}`, { method: 'PUT', body: input }),

  setStatus: (id: string, status: EventStatus) =>
    request<EventItem>(`/events/${id}/status`, { method: 'PATCH', body: { status } }),
}
