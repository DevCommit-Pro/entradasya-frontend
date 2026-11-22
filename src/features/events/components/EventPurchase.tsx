import type { EventItem } from '../../../api/types'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { formatMoney } from '../../../lib/format'
import { MAX_TICKETS_PER_ORDER, roleLabel } from '../../../lib/labels'
import { useSession } from '../../../session/useSession'
import { eventAvailability, isPast, minPrice } from '../event-utils'
import { PurchaseNotice } from './PurchaseNotice'

interface EventPurchaseProps {
  event: EventItem
}

/**
 * Talón de la entrada en el detalle: la compra o, si no se puede comprar,
 * el motivo y qué hacer en su lugar.
 */
export function EventPurchase({ event }: EventPurchaseProps) {
  const { user } = useSession()
  const soldOut = eventAvailability(event) === 'soldOut'
  const backToBillboard = (
    <ButtonLink to="/" viewTransition variant="secondary" size="sm">
      Ver otros eventos
    </ButtonLink>
  )

  if (event.status === 'cancelled') {
    return (
      <PurchaseNotice tone="danger" title="Evento cancelado" action={backToBillboard}>
        El organizador canceló este evento y ya no vende entradas.
      </PurchaseNotice>
    )
  }
  if (event.status === 'draft') {
    return (
      <PurchaseNotice tone="info" title="Borrador sin publicar">
        Este evento todavía no está a la venta. Publícalo desde tu panel para que aparezca en la cartelera.
      </PurchaseNotice>
    )
  }
  if (isPast(event)) {
    return (
      <PurchaseNotice tone="info" title="Este evento ya pasó" action={backToBillboard}>
        La venta de entradas terminó. Busca la próxima fecha en la cartelera.
      </PurchaseNotice>
    )
  }
  if (soldOut) {
    return (
      <PurchaseNotice tone="danger" title="Agotado" action={backToBillboard}>
        Se vendieron todas las entradas de todos los sectores.
      </PurchaseNotice>
    )
  }
  if (user && user.role !== 'customer') {
    const isOwner = user.role === 'organizer' && user.id === event.organizerId
    return (
      <PurchaseNotice
        tone="info"
        title="Solo las cuentas de cliente compran entradas"
        action={
          isOwner ? (
            <ButtonLink to={`/organizador/eventos/${event.id}`} viewTransition variant="secondary" size="sm">
              Ver ventas del evento
            </ButtonLink>
          ) : undefined
        }
      >
        Ingresaste como {roleLabel[user.role].toLowerCase()}. Para comprar, ingresa con una cuenta de cliente.
      </PurchaseNotice>
    )
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex flex-col">
        <span className="text-sm font-medium text-primary-800">Entradas desde</span>
        <span className="font-display text-3xl font-extrabold tracking-tight text-primary-950 tabular-nums">
          {formatMoney(minPrice(event))}
        </span>
        <span className="text-sm text-fg-muted">
          Máximo {MAX_TICKETS_PER_ORDER} entradas por compra, del mismo sector.
        </span>
      </p>
      <ButtonLink to={`/comprar/${event.id}`} viewTransition size="lg" className="whitespace-nowrap">
        Comprar entradas
      </ButtonLink>
    </div>
  )
}
