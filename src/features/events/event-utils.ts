import type { EventItem, Sector } from '../../api/types'

/** Estado de venta de un evento o de un sector. */
export type Availability = 'available' | 'low' | 'soldOut'

/** Proporción del cupo por debajo de la cual se avisa "Últimas entradas". */
const LOW_STOCK_RATIO = 0.1

function availabilityOf(available: number, capacity: number): Availability {
  if (available <= 0) return 'soldOut'
  if (available < capacity * LOW_STOCK_RATIO) return 'low'
  return 'available'
}

export function sectorAvailability(sector: Sector): Availability {
  return availabilityOf(sector.available, sector.capacity)
}

/** Agotado si ningún sector tiene cupo; "low" si queda menos del 10 % del total. */
export function eventAvailability(event: Pick<EventItem, 'sectors'>): Availability {
  const capacity = event.sectors.reduce((sum, s) => sum + s.capacity, 0)
  const available = event.sectors.reduce((sum, s) => sum + Math.max(0, s.available), 0)
  return availabilityOf(available, capacity)
}

/** Precio más bajo entre los sectores con cupo (o entre todos, si está agotado). */
export function minPrice(event: Pick<EventItem, 'sectors'>): number {
  const withStock = event.sectors.filter((s) => s.available > 0)
  const pool = withStock.length > 0 ? withStock : event.sectors
  return pool.length > 0 ? Math.min(...pool.map((s) => s.price)) : 0
}

/** Evento destacado de la cartelera: el marcado como `featured` o, si no hay, el más próximo. */
export function pickFeatured(events: EventItem[]): EventItem | undefined {
  return events.find((e) => e.featured) ?? events[0]
}

/** Los eventos de hoy siguen vigentes unas horas después de empezar (igual que la cartelera). */
export function isPast(event: Pick<EventItem, 'date'>): boolean {
  return Date.parse(event.date) < Date.now() - 6 * 3_600_000
}

export type Timeframe = 'week' | 'month' | 'later'

export const timeframeLabel: Record<Timeframe, string> = {
  week: 'Esta semana',
  month: 'Este mes',
  later: 'Más adelante',
}

/** Agrupa por cercanía: próximos 7 días, próximos 31 días o después. */
export function timeframeOf(iso: string): Timeframe {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((startOfDay(new Date(iso)) - startOfDay(new Date())) / 86_400_000)
  if (days <= 7) return 'week'
  if (days <= 31) return 'month'
  return 'later'
}

/** Primera letra en mayúscula: "dentro de 5 días" pasa a "Dentro de 5 días". */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
