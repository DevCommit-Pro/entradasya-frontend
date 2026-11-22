import { Link } from 'react-router'
import type { Order } from '../../../api/types'
import { Badge } from '../../../components/ui/Badge'
import { cn } from '../../../lib/cn'
import { dateParts, formatDateShort, formatMoney, formatTime } from '../../../lib/format'
import { orderPresentation } from '../../../lib/labels'
import { orderBadgeLabel } from '../order-status'

interface OrderRowProps {
  order: Order
}

/**
 * Una compra del historial: evento, sector, total, estado y acceso a sus
 * entradas (solo si ya se emitieron) o a su estado. El estado sale de
 * `orderPresentation`, no de `status` solo (§21.3).
 */
export function OrderRow({ order }: OrderRowProps) {
  const { day, month, year } = dateParts(order.eventDate)
  const presentation = orderPresentation(order)
  const { showTickets, isFinal } = presentation
  const isPast = Date.parse(order.eventDate) < Date.now()
  const highlight = showTickets && !isPast
  // El total se tacha solo si no hubo cobro; un pago en duda no se tacha.
  const notCharged = order.status === 'rejected' || order.status === 'cancelled'
  const ready = showTickets && isFinal
  const link = showTickets
    ? { to: `/mis-entradas?orden=${order.id}`, label: order.quantity === 1 ? 'Ver entrada' : 'Ver entradas' }
    : { to: `/compras/${order.id}`, label: isFinal ? 'Ver detalle' : 'Ver estado' }

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-x-6 sm:p-5">
      <div
        className={cn(
          'flex w-16 flex-col items-center justify-center self-start rounded-xl py-2 leading-none sm:self-center',
          highlight ? 'bg-primary text-on-primary' : 'bg-gray-100 text-gray-700',
        )}
        aria-hidden="true"
      >
        <span className="font-display text-2xl font-extrabold tabular-nums">{day}</span>
        <span className="mt-1 text-xs font-semibold">{month}</span>
        <span className={cn('text-xs', highlight ? 'text-primary-200' : 'text-gray-500')}>{year}</span>
      </div>

      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="text-lg leading-snug">
          <Link
            to={`/compras/${order.id}`}
            viewTransition
            className="text-fg no-underline decoration-2 underline-offset-4 hover:text-primary-800 hover:underline"
          >
            {order.eventName}
          </Link>
        </h2>
        <p className="text-sm text-fg-muted">
          Evento el {formatDateShort(order.eventDate)} a las {formatTime(order.eventDate)}, {order.venue}
        </p>
        <p className="text-sm text-fg">
          <span className="font-semibold">
            {order.sectorName} × {order.quantity}
          </span>
          <span className="text-fg-muted">
            , comprada el {formatDateShort(order.createdAt)} con la tarjeta •••• {order.cardLast4}
          </span>
        </p>
        {!ready && <p className="text-sm font-semibold text-gray-800">{presentation.title}</p>}
      </div>

      <div className="col-span-2 flex items-center justify-between gap-4 border-t border-line pt-3 sm:col-span-1 sm:flex-col sm:items-end sm:justify-center sm:gap-1.5 sm:border-0 sm:pt-0">
        <Badge tone={presentation.tone} dot>
          {orderBadgeLabel(order, presentation)}
        </Badge>
        <span
          className={cn(
            'font-display text-xl font-extrabold tracking-tight tabular-nums',
            notCharged ? 'text-fg-muted line-through decoration-1' : 'text-fg',
          )}
        >
          <span className="sr-only">Total: </span>
          {formatMoney(order.total)}
        </span>
        <Link to={link.to} viewTransition className="text-sm font-semibold">
          {link.label}
        </Link>
      </div>
    </li>
  )
}
