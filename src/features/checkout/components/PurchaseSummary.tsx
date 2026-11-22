import type { ReactNode } from 'react'
import type { EventItem, Sector } from '../../../api/types'
import { Poster } from '../../../components/brand/Poster'
import { formatDateLong, formatMoney, formatTime } from '../../../lib/format'
import { capitalize } from '../text'

interface PurchaseSummaryProps {
  event: EventItem
  /** Sector elegido (o el del intento enviado, con el precio de ese momento). */
  sector: Pick<Sector, 'name' | 'price'> | undefined
  quantity: number
  /** Pie del talón: el botón "Pagar" o una nota mientras el intento está en curso. */
  action: ReactNode
}

/**
 * Resumen de escritorio con forma de entrada: arriba el cartel, abajo el talón
 * con el detalle y el total. Las dos mitades miden lo mismo para que el troquel
 * coincida con las muescas.
 */
export function PurchaseSummary({ event, sector, quantity, action }: PurchaseSummaryProps) {
  const total = sector ? sector.price * quantity : 0

  return (
    <aside aria-label="Resumen de la compra" className="grid grid-rows-[1fr_auto_1fr] overflow-hidden rounded-2xl ticket-notches">
      <Poster event={event} className="min-h-64" />
      <div className="bg-primary-50 px-6">
        <div className="perforation" />
      </div>
      <div className="flex flex-col justify-between gap-5 bg-primary-50 px-6 pt-4 pb-6">
        <p className="text-sm text-fg-muted">
          {capitalize(formatDateLong(event.date))}, {formatTime(event.date)}
          <br />
          {event.venue}, {event.city}
        </p>

        <dl className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="font-semibold text-fg">
              {sector ? `${sector.name} × ${quantity}` : 'Elige un sector'}
            </dt>
            <dd className="text-sm text-fg-muted tabular-nums">{sector && `${formatMoney(sector.price)} c/u`}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-primary-200 pt-3">
            <dt className="text-fg-muted">Total</dt>
            <dd className="font-display text-3xl font-extrabold tracking-tight text-primary tabular-nums">{formatMoney(total)}</dd>
          </div>
        </dl>

        {action}
      </div>
    </aside>
  )
}
