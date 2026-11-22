import { Link } from 'react-router'
import type { EventItem } from '../../../api/types'
import { Poster } from '../../../components/brand/Poster'
import { Badge } from '../../../components/ui/Badge'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { formatDateLong, formatMoney, formatRelativeDay, formatTime } from '../../../lib/format'
import { categorySingular } from '../../../lib/labels'
import { useSession } from '../../../session/useSession'
import { capitalize, eventAvailability, minPrice } from '../event-utils'
import { EventIcon } from './EventIcon'

interface FeaturedEventProps {
  event: EventItem
}

/**
 * Evento destacado de la cartelera, presentado como una entrada grande:
 * cartel, datos y talón troquelado con el precio y la compra.
 */
export function FeaturedEvent({ event }: FeaturedEventProps) {
  const { user } = useSession()
  const availability = eventAvailability(event)
  const soldOut = availability === 'soldOut'
  const canBuy = !soldOut && (!user || user.role === 'customer')
  const detailPath = `/eventos/${event.id}`

  return (
    <article
      aria-labelledby="featured-title"
      className="grid animate-rise overflow-hidden rounded-2xl bg-white text-fg lg:ticket-notches sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)_minmax(0,17.5rem)]"
      style={{ animationDelay: '80ms' }}
    >
      <Link to={detailPath} viewTransition className="block p-4 pb-0 no-underline sm:p-5 sm:pr-0 lg:pr-0" tabIndex={-1} aria-hidden="true">
        <Poster event={event} className="aspect-square rounded-xl sm:aspect-[4/5]" />
      </Link>

      <div className="flex animate-rise flex-col gap-5 p-5 sm:p-6 lg:py-8 lg:pr-8" style={{ animationDelay: '180ms' }}>
        <div className="flex flex-wrap gap-2">
          <Badge tone="accent">{capitalize(formatRelativeDay(event.date))}</Badge>
          <Badge tone="brand">{categorySingular[event.category]}</Badge>
        </div>
        <h2 id="featured-title" className="text-3xl text-primary-950 sm:text-4xl">
          <Link to={detailPath} viewTransition className="text-inherit no-underline hover:text-primary-800 hover:underline">
            {event.name}
          </Link>
        </h2>
        <ul className="flex flex-col gap-2.5 text-fg">
          <li className="flex items-start gap-2.5">
            <EventIcon name="calendar" className="mt-0.5 text-primary-600" />
            <span>
              {capitalize(formatDateLong(event.date))}, {formatTime(event.date)}
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <EventIcon name="pin" className="mt-0.5 text-primary-600" />
            <span>
              {event.venue}, {event.city}
            </span>
          </li>
        </ul>
        <p className="line-clamp-3 hidden max-w-[60ch] text-fg-muted sm:block">{event.description}</p>
      </div>

      <div
        className="flex animate-rise flex-col justify-center gap-4 border-t-2 border-dashed border-gray-200 bg-primary-pastel-100 p-5 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between sm:p-6 lg:col-span-1 lg:flex-col lg:items-stretch lg:justify-center lg:border-t-0 lg:border-l-2 lg:px-8"
        style={{ animationDelay: '280ms' }}
      >
        <p className="flex flex-col">
          <span className="text-sm font-medium text-primary-800">{soldOut ? 'Precio' : 'Entradas desde'}</span>
          <span className="font-display text-4xl font-extrabold tracking-tight text-primary-950 tabular-nums">
            {formatMoney(minPrice(event))}
          </span>
          {availability === 'low' && <span className="mt-1 text-sm font-semibold text-primary-800">Quedan pocas entradas</span>}
          {soldOut && <span className="mt-1 text-sm font-semibold text-danger">Agotado</span>}
        </p>
        <div className="flex flex-col items-stretch gap-3 sm:items-center lg:items-stretch">
          {canBuy ? (
            <ButtonLink to={`/comprar/${event.id}`} viewTransition size="lg" className="w-full whitespace-nowrap sm:w-auto lg:w-full">
              Comprar entradas
            </ButtonLink>
          ) : (
            <ButtonLink to={detailPath} viewTransition size="lg" className="w-full whitespace-nowrap sm:w-auto lg:w-full">
              Ver evento
            </ButtonLink>
          )}
          {canBuy && (
            <Link to={detailPath} viewTransition className="self-center text-sm font-semibold">
              Ver sectores y precios
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}
