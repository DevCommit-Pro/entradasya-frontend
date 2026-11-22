import { Link } from 'react-router'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { cn } from '../../../lib/cn'
import { dateParts, formatMoney, formatTime } from '../../../lib/format'
import { isPast, occupiedTotal } from '../event-utils'
import type { EventWithSales } from '../types'
import { CapacityMeter } from './CapacityMeter'
import { StatusBadge } from './StatusBadge'

interface EventRowProps {
  row: EventWithSales
}

/**
 * Fila de la lista de eventos. En escritorio es una fila de tabla (grilla de 6 columnas);
 * en móvil, el talón con la fecha queda a la izquierda y los datos se apilan.
 */
export function EventRow({ row }: EventRowProps) {
  const { event, stats } = row
  const past = isPast(event.date)
  const cancelled = event.status === 'cancelled'
  const { day, month, weekday, year } = dateParts(event.date)
  const salesUrl = `/organizador/eventos/${event.id}`

  return (
    <li className="grid grid-cols-[3.75rem_minmax(0,1fr)] gap-x-4 gap-y-3 py-5 lg:grid-cols-[4.5rem_minmax(0,1fr)_7.5rem_11rem_8.5rem_12.5rem] lg:items-center lg:gap-x-6">
      {/* Talón con la fecha */}
      <div
        className={cn(
          'row-span-4 flex flex-col items-center self-start rounded-xl border border-dashed py-2 text-center lg:order-1 lg:row-span-1 lg:self-center',
          past || cancelled ? 'border-gray-300 text-gray-500' : 'border-primary-200 bg-primary-50 text-primary-800',
        )}
      >
        <span className="text-xs font-semibold">{weekday}</span>
        <span className="font-display text-3xl leading-none font-extrabold tabular-nums">{day}</span>
        <span className="text-xs font-semibold">{month}</span>
        <span className="sr-only">{year}, </span>
        <span className="mt-1 text-xs text-fg-muted tabular-nums">{formatTime(event.date)}</span>
      </div>

      <div className="flex min-w-0 flex-col gap-0.5 lg:order-2">
        <Link
          to={salesUrl}
          viewTransition
          className="font-display text-lg leading-snug font-bold text-fg no-underline hover:text-primary-700 hover:underline"
        >
          {event.name}
        </Link>
        <p className="truncate text-sm text-fg-muted">
          {event.venue}, {event.city}
        </p>
        {past && !cancelled && <p className="text-sm font-medium text-fg-muted">Ya se realizó</p>}
      </div>

      <div className="flex items-center justify-between gap-3 lg:contents">
        <StatusBadge status={event.status} className="w-fit lg:order-3" />
        <p className="flex flex-col items-end lg:order-5 lg:items-end">
          <span className={cn('font-display text-lg font-bold tabular-nums', cancelled ? 'text-fg-muted line-through' : 'text-fg')}>
            {formatMoney(stats.revenue)}
          </span>
          <span className="text-xs text-fg-muted lg:sr-only">Ingresos</span>
        </p>
      </div>

      <CapacityMeter
        sold={stats.ticketsSold}
        capacity={stats.capacity}
        occupied={cancelled ? undefined : occupiedTotal(event)}
        muted={cancelled}
        className="lg:order-4"
      />

      <div className="-ml-3 flex flex-wrap gap-1 lg:order-6 lg:ml-0 lg:justify-end">
        <ButtonLink to={salesUrl} viewTransition variant="ghost" size="sm" aria-label={`Ver ventas de ${event.name}`}>
          Ver ventas
        </ButtonLink>
        {!cancelled && (
          <ButtonLink
            to={`${salesUrl}/editar`}
            viewTransition
            variant="ghost"
            size="sm"
            aria-label={`Editar ${event.name}`}
          >
            Editar
          </ButtonLink>
        )}
      </div>
    </li>
  )
}
