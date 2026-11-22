import type { Ticket } from '../../../api/types'
import { TicketCard } from './TicketCard'

interface TicketSectionProps {
  id: string
  title: string
  tickets: Ticket[]
}

/** Grupo de entradas con título ("Próximas", "Pasadas") y la cantidad. */
export function TicketSection({ id, title, tickets }: TicketSectionProps) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-5">
      <h2 id={id} className="flex items-baseline gap-3 text-2xl">
        {title}
        <span className="font-sans text-base font-medium tracking-normal text-fg-muted">{tickets.length === 1 ? '1 entrada' : `${tickets.length} entradas`}</span>
      </h2>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {tickets.map((ticket) => (
          <li key={ticket.id}>
            <TicketCard ticket={ticket} />
          </li>
        ))}
      </ul>
    </section>
  )
}
