import type { Order } from '../../../api/types'
import { formatDateLong, formatMoney, formatTime } from '../../../lib/format'
import { paymentStatusLabel, ticketIssuanceStatusLabel } from '../../../lib/labels'
import { capitalize } from '../text'

interface OrderFactsProps {
  order: Order
  /** Agrega el estado del pago y de las entradas (útil mientras la compra no terminó). */
  showProgress?: boolean
}

/** Detalle de una compra: evento, fecha, lugar, sector, cantidad, total y tarjeta. */
export function OrderFacts({ order, showProgress = false }: OrderFactsProps) {
  const rows: Array<[string, string]> = [
    ['Evento', order.eventName],
    ['Fecha', `${capitalize(formatDateLong(order.eventDate))}, ${formatTime(order.eventDate)}`],
    ['Lugar', `${order.venue}, ${order.city}`],
    ['Sector', `${order.sectorName} × ${order.quantity}`],
    ['Precio por entrada', formatMoney(order.unitPrice)],
    ['Tarjeta', `•••• ${order.cardLast4}`],
  ]
  if (showProgress) {
    rows.push(['Pago', paymentStatusLabel[order.paymentStatus]], ['Entradas', ticketIssuanceStatusLabel[order.ticketIssuanceStatus]])
  }

  return (
    <dl className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
      {rows.map(([label, value]) => (
        <div key={label} className="flex flex-col gap-0.5 px-5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
          <dt className="shrink-0 text-sm text-fg-muted">{label}</dt>
          <dd className="font-medium text-fg tabular-nums sm:text-right">{value}</dd>
        </div>
      ))}
      <div className="flex items-baseline justify-between gap-6 bg-primary-50 px-5 py-4">
        <dt className="font-semibold text-fg">Total</dt>
        <dd className="font-display text-2xl font-extrabold tracking-tight text-primary tabular-nums">{formatMoney(order.total)}</dd>
      </div>
    </dl>
  )
}
