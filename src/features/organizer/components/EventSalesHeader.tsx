import type { ReactNode } from 'react'
import type { EventItem } from '../../../api/types'
import { Poster } from '../../../components/brand/Poster'
import { BackLink } from '../../../components/ui/BackLink'
import { formatDateLong, formatTime } from '../../../lib/format'
import { isPast } from '../event-utils'
import { StatusBadge } from './StatusBadge'

interface EventSalesHeaderProps {
  event: EventItem
  /** Botones según el estado del evento. */
  actions?: ReactNode
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Encabezado de la página de ventas: cartel, nombre, fecha, lugar, estado y acciones. */
export function EventSalesHeader({ event, actions }: EventSalesHeaderProps) {
  const past = isPast(event.date)
  return (
    <header className="flex flex-col gap-5">
      <BackLink to="/organizador">Mis eventos</BackLink>
      <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-x-4 gap-y-5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-8">
        <Poster event={event} bare={false} className="aspect-[3/4] w-full rounded-xl shadow-md sm:row-span-2" />
        <div className="flex min-w-0 flex-col gap-2 sm:pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={event.status} />
            {past && event.status !== 'cancelled' && <span className="text-sm font-medium text-fg-muted">Ya se realizó</span>}
          </div>
          <h1 className="text-2xl sm:text-4xl">{event.name}</h1>
          <p className="text-fg-muted sm:text-lg">
            {capitalize(formatDateLong(event.date))}, {formatTime(event.date)}
            <br />
            {event.venue}, {event.city}
          </p>
        </div>
        {actions && <div className="col-span-2 flex flex-wrap gap-3 sm:col-span-1 sm:col-start-2">{actions}</div>}
      </div>
    </header>
  )
}
