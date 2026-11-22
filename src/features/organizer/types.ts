import type { EventItem, SalesStats } from '../../api/types'

/** Un evento del organizador con sus ventas (une `useMyEvents` y `useSalesStats`). */
export interface EventWithSales {
  event: EventItem
  stats: SalesStats
}

/** Qué botón guardó el formulario: define el estado enviado y el aviso de confirmación. */
export type SaveIntent = 'draft' | 'publish' | 'update'
