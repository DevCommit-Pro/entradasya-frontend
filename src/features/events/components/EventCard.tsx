import { Link, useViewTransitionState } from 'react-router'
import type { EventItem } from '../../../api/types'
import { Poster } from '../../../components/brand/Poster'
import { Badge } from '../../../components/ui/Badge'
import { dateParts, formatMoney, formatRelativeDay, formatTime } from '../../../lib/format'
import { capitalize, eventAvailability, minPrice } from '../event-utils'

interface EventCardProps {
  event: EventItem
}

/** Cartel de la cartelera con lo esencial para decidir: cuándo, dónde y desde cuánto. */
export function EventCard({ event }: EventCardProps) {
  const to = `/eventos/${event.id}`
  // Solo el cartel que se abre lleva el nombre de la transición (debe ser único en la página).
  const opening = useViewTransitionState(to)
  const availability = eventAvailability(event)
  const soldOut = availability === 'soldOut'
  const { weekday, day, month } = dateParts(event.date)

  return (
    <Link to={to} viewTransition className="group flex flex-col gap-3 rounded-2xl text-fg no-underline hover:text-fg">
      <div className="relative">
        <Poster
          event={event}
          className={soldOut ? 'aspect-[4/5] rounded-2xl opacity-55' : 'aspect-[4/5] rounded-2xl'}
          transitionName={opening ? 'event-poster' : undefined}
        />
        {soldOut && (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="-rotate-12 rounded-lg border-[3px] border-danger bg-white px-3 py-1 font-display text-xl font-extrabold tracking-wide text-danger uppercase sm:text-2xl">
              Agotado
            </span>
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1 px-0.5">
        <p className="text-sm">
          <span className="font-semibold text-primary-700">{capitalize(formatRelativeDay(event.date))}</span>
          <span className="block text-fg-muted sm:ml-2 sm:inline">
            {weekday} {day} {month}, {formatTime(event.date)}
          </span>
        </p>
        <h4 className="line-clamp-2 text-base leading-snug sm:text-lg decoration-2 underline-offset-4 group-hover:underline">
          {event.name}
        </h4>
        <p className="truncate text-sm text-fg-muted">
          {event.venue}, {event.city}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="text-sm text-fg">
            {soldOut ? (
              <span className="font-semibold text-danger">Sin entradas disponibles</span>
            ) : (
              <>
                Desde <span className="font-semibold tabular-nums">{formatMoney(minPrice(event))}</span>
              </>
            )}
          </p>
          {availability === 'low' && (
            <Badge tone="warning" className="text-xs">
              Últimas entradas
            </Badge>
          )}
        </div>
      </div>
    </Link>
  )
}
