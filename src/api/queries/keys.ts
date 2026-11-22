import type { EventFilters } from '../types'

/** Claves de caché de React Query. Únicas para toda la app. */
export const queryKeys = {
  events: {
    all: ['events'] as const,
    list: (filters: EventFilters) => ['events', 'list', filters] as const,
    detail: (id: string) => ['events', 'detail', id] as const,
    mine: ['events', 'mine'] as const,
  },
  orders: {
    all: ['orders'] as const,
    mine: ['orders', 'mine'] as const,
    detail: (id: string) => ['orders', 'detail', id] as const,
    stats: ['orders', 'stats'] as const,
    eventStats: (eventId: string) => ['orders', 'stats', eventId] as const,
  },
  tickets: {
    all: ['tickets'] as const,
    mine: ['tickets', 'mine'] as const,
    detail: (id: string) => ['tickets', 'detail', id] as const,
  },
  checkin: {
    stats: (eventId: string) => ['checkin', 'stats', eventId] as const,
  },
}
