import type { Ticket } from '../../api/types'

export interface TicketGroups {
  upcoming: Ticket[]
  past: Ticket[]
}

function startOfToday(): number {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
}

/** Próximas (desde hoy, la más cercana primero) y pasadas (la más reciente primero). */
export function groupTickets(tickets: Ticket[]): TicketGroups {
  const today = startOfToday()
  const upcoming = tickets
    .filter((t) => Date.parse(t.eventDate) >= today)
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
  const past = tickets
    .filter((t) => Date.parse(t.eventDate) < today)
    .sort((a, b) => b.eventDate.localeCompare(a.eventDate))
  return { upcoming, past }
}

/** Una entrada ya no sirve para ingresar: usada, anulada o de un evento pasado. */
export function isSpent(ticket: Ticket): boolean {
  return ticket.status !== 'valid' || Date.parse(ticket.eventDate) < startOfToday()
}
