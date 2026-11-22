import type { Ticket } from '../../../api/types'
import { Logo } from '../../../components/brand/Logo'
import { Badge } from '../../../components/ui/Badge'
import { cn } from '../../../lib/cn'
import { formatDateLong, formatRelativeDay, formatTime } from '../../../lib/format'
import { ticketStatusLabel } from '../../../lib/labels'
import { isSpent } from '../group-tickets'
import { capitalize } from '../text'
import { TicketQr } from './TicketQr'
import { UsedStamp } from './UsedStamp'

interface TicketPassProps {
  ticket: Ticket
}

/**
 * La entrada a pantalla: arriba el evento, troquel y abajo el QR grande con el
 * código. Las dos mitades miden lo mismo para que el troquel coincida con las muescas.
 */
export function TicketPass({ ticket }: TicketPassProps) {
  const spent = isSpent(ticket)
  const upcoming = Date.parse(ticket.eventDate) >= Date.now() - 6 * 3_600_000

  return (
    <article
      aria-labelledby="ticket-event"
      className="grid grid-rows-[1fr_auto_1fr] overflow-hidden rounded-2xl ticket-notches"
    >
      <div
        className={cn(
          'flex flex-col justify-between gap-6 p-6 sm:p-7',
          spent ? 'bg-gray-700 text-white' : 'bg-primary text-on-primary',
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <Logo variant="inverse" iconOnly title="" className="h-7 w-auto" />
          {ticket.status !== 'valid' ? (
            <Badge>{ticketStatusLabel[ticket.status]}</Badge>
          ) : upcoming ? (
            <Badge tone="brand">{capitalize(formatRelativeDay(ticket.eventDate))}</Badge>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <h1 id="ticket-event" className="text-3xl leading-[1.05] sm:text-4xl">
            {ticket.eventName}
          </h1>
          <p className="text-lg font-semibold">
            {capitalize(formatDateLong(ticket.eventDate))}, {formatTime(ticket.eventDate)}
          </p>
          <p className={spent ? 'text-gray-200' : 'text-primary-200'}>
            {ticket.venue}, {ticket.city}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-0.5">
            <dt className={cn('text-sm', spent ? 'text-gray-200' : 'text-primary-200')}>Sector</dt>
            <dd className="text-lg font-semibold">{ticket.sectorName}</dd>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <dt className={cn('text-sm', spent ? 'text-gray-200' : 'text-primary-200')}>Titular</dt>
            <dd className="truncate text-lg font-semibold">{ticket.holderName}</dd>
          </div>
        </dl>
      </div>

      <div className="bg-white px-5">
        <div className="perforation" />
      </div>

      <div className="flex flex-col items-center justify-center gap-4 bg-white p-5 sm:p-7">
        <div className="relative w-full max-w-[18.5rem]">
          <TicketQr code={ticket.code} size={264} dimmed={spent} className="w-full p-3" />
          {ticket.status !== 'valid' && <UsedStamp label={ticketStatusLabel[ticket.status]} />}
        </div>
        <p className="text-center">
          <span className="block text-sm text-fg-muted">Código</span>
          <span className="font-display text-3xl font-extrabold tracking-wide text-fg tabular-nums">{ticket.code}</span>
        </p>
      </div>
    </article>
  )
}
