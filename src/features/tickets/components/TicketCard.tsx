import { Link } from 'react-router'
import type { Ticket } from '../../../api/types'
import { Badge } from '../../../components/ui/Badge'
import { cn } from '../../../lib/cn'
import { dateParts, formatRelativeDay, formatTime } from '../../../lib/format'
import { ticketStatusLabel } from '../../../lib/labels'
import { isSpent } from '../group-tickets'
import { capitalize } from '../text'
import { TicketQr } from './TicketQr'

interface TicketCardProps {
  ticket: Ticket
}

const SOON_DAYS = 7

/** Entrada de la lista: arriba el evento, troquel, y en el talón el QR, el sector y el código. */
export function TicketCard({ ticket }: TicketCardProps) {
  const spent = isSpent(ticket)
  const { day, month, weekday } = dateParts(ticket.eventDate)
  const daysAway = (Date.parse(ticket.eventDate) - Date.now()) / 86_400_000
  const soon = !spent && daysAway < SOON_DAYS

  return (
    <Link
      to={`/mis-entradas/${ticket.id}`}
      viewTransition
      aria-label={`Entrada para ${ticket.eventName}, ${ticket.sectorName}, código ${ticket.code}${ticket.status !== 'valid' ? `, ${ticketStatusLabel[ticket.status]}` : ''}`}
      className="group block h-full rounded-2xl text-fg no-underline hover:text-fg"
    >
      <article
        className={cn(
          'grid h-full grid-rows-[1fr_auto_1fr] overflow-hidden rounded-2xl ticket-notches',
          spent && 'opacity-80',
        )}
      >
        <div
          className={cn(
            'flex items-start gap-4 p-5 transition-colors',
            spent ? 'bg-gray-200 text-gray-800' : 'bg-primary text-on-primary group-hover:bg-primary-800',
          )}
        >
          <p className="flex w-12 shrink-0 flex-col items-center font-display leading-none font-extrabold">
            <span className="text-4xl tabular-nums">{day}</span>
            <span className="mt-1 text-sm">{month}</span>
          </p>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h3 className="line-clamp-2 text-lg leading-snug">{ticket.eventName}</h3>
            <p className={cn('text-sm', spent ? 'text-gray-700' : 'text-primary-200')}>
              <span className="capitalize">{weekday}</span> {formatTime(ticket.eventDate)}, {ticket.venue}
            </p>
            {ticket.status !== 'valid' ? (
              <Badge className="mt-1 w-fit">{ticketStatusLabel[ticket.status]}</Badge>
            ) : soon ? (
              <Badge tone="brand" className="mt-1 w-fit">
                {capitalize(formatRelativeDay(ticket.eventDate))}
              </Badge>
            ) : null}
          </div>
        </div>

        <div className={cn('px-4', spent ? 'bg-gray-50' : 'bg-primary-50')}>
          <div className="perforation" />
        </div>

        <div className={cn('flex items-center gap-4 p-5', spent ? 'bg-gray-50' : 'bg-primary-50')}>
          <TicketQr code={ticket.code} size={72} dimmed={spent} labelled={false} className="w-22" />
          <dl className="flex min-w-0 flex-col gap-1.5 text-sm">
            <div>
              <dt className="sr-only">Sector</dt>
              <dd className="font-semibold text-fg">{ticket.sectorName}</dd>
            </div>
            <div>
              <dt className="sr-only">Titular</dt>
              <dd className="truncate text-fg-muted">{ticket.holderName}</dd>
            </div>
            <div>
              <dt className="sr-only">Código</dt>
              <dd className="font-display text-base font-bold tracking-wide text-fg tabular-nums">{ticket.code}</dd>
            </div>
          </dl>
        </div>
      </article>
    </Link>
  )
}
