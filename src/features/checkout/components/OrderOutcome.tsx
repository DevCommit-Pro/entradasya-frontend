import { useState } from 'react'
import { errorMessage } from '../../../api/http'
import type { Order } from '../../../api/types'
import { Badge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { orderEmailNotice, orderStatusLabel, processingStatusLabel, type OrderPresentation } from '../../../lib/labels'
import { EmailNotice } from './EmailNotice'
import { OrderFacts } from './OrderFacts'
import { TicketStack } from './TicketStack'

interface OrderOutcomeProps {
  order: Order
  presentation: OrderPresentation
  /** Se está consultando la orden cada 2 s. */
  isPolling: boolean
  /** Pasaron 30 s sin terminar: se ofrece “Consultar estado”. */
  pollingExpired: boolean
  /** Falló la última actualización; se muestra el último estado conocido. */
  refreshError: Error | null
  /** GET de la orden (nunca vuelve a comprar). */
  onCheckAgain: () => Promise<void>
}

/** Clave del estado visible: cambia cuando avanza cualquiera de los tres procesos. */
function stateKey(order: Order): string {
  return [order.status, order.paymentStatus, order.ticketIssuanceStatus, order.processingStatus].join('|')
}

/**
 * Resultado de una compra que no es la celebración final (§21.3): en proceso,
 * en recuperación, rechazada o cancelada. Título, texto y tono salen de
 * `orderPresentation`; la pantalla cambia sola mientras se sondea.
 */
export function OrderOutcome({
  order,
  presentation,
  isPolling,
  pollingExpired,
  refreshError,
  onCheckAgain,
}: OrderOutcomeProps) {
  const [checking, setChecking] = useState(false)
  const { title, description, tone, showTickets, canRetryPurchase, isFinal } = presentation
  const recovering = order.processingStatus === 'recovery_required'
  // Las entradas todavía pueden llegar: se muestra su silueta.
  const ticketsMayCome = order.status === 'pending' || order.status === 'paid'
  // recovery_required: solo consultar e ir al historial, nunca volver a pagar.
  const showCheck = !isFinal && (recovering || !isPolling)
  const emailNotice = orderEmailNotice(order)

  async function checkAgain() {
    setChecking(true)
    try {
      await onCheckAgain()
    } finally {
      setChecking(false)
    }
  }

  const retry = canRetryPurchase
    ? order.rejectionReason === 'sold_out'
      ? { label: 'Elegir otro sector', to: `/comprar/${order.eventId}` }
      : { label: 'Intentar con otra tarjeta', to: `/comprar/${order.eventId}?sector=${order.sectorId}` }
    : null

  return (
    <div
      className={
        ticketsMayCome
          ? 'grid items-start gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]'
          : 'mx-auto max-w-2xl'
      }
    >
      {/* En móvil se omite la silueta: el estado va primero, sin desplazar. */}
      {ticketsMayCome && (
        <div className="hidden lg:sticky lg:top-24 lg:block lg:pt-8">
          <TicketStack order={order} pending />
        </div>
      )}

      <div className="flex flex-col gap-6">
        <div role="status" aria-live="polite" aria-atomic="true">
          <div key={stateKey(order)} className="flex animate-fade flex-col items-start gap-3">
            <Badge tone={tone} dot>
              {isFinal ? orderStatusLabel[order.status] : processingStatusLabel[order.processingStatus]}
            </Badge>
            <h1 className="text-4xl sm:text-5xl">{title}</h1>
            <p className="max-w-[56ch] text-lg text-fg-muted">{description}</p>
          </div>
        </div>

        {isPolling && (
          <p className="flex items-center gap-2 text-sm text-fg-muted">
            <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-primary-500" />
            Actualizando…
          </p>
        )}

        {pollingExpired && (
          <p className="rounded-2xl bg-info-soft p-4 text-gray-900">
            La compra sigue en proceso. Puedes consultar su estado sin volver a pagar.
          </p>
        )}

        {refreshError && (
          <p className="rounded-lg bg-gray-50 px-4 py-3 text-sm text-fg-muted">
            No pudimos actualizar el estado: {errorMessage(refreshError)} Te mostramos el último que conocemos
            {isPolling ? ' y seguimos consultando.' : '.'}
          </p>
        )}

        {emailNotice && <EmailNotice message={emailNotice} />}

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {showTickets && (
            <ButtonLink to={`/mis-entradas?orden=${order.id}`} viewTransition size="lg">
              Ver mis entradas
            </ButtonLink>
          )}
          {showCheck && (
            <Button
              size="lg"
              variant={showTickets ? 'secondary' : 'primary'}
              onClick={() => void checkAgain()}
              loading={checking}
            >
              {checking ? 'Consultando estado' : 'Consultar estado'}
            </Button>
          )}
          {retry && (
            <ButtonLink to={retry.to} viewTransition size="lg">
              {retry.label}
            </ButtonLink>
          )}
          {isFinal && !retry && !showTickets && (
            <ButtonLink to="/" viewTransition size="lg">
              Ver otros eventos
            </ButtonLink>
          )}
          <ButtonLink to="/mis-compras" viewTransition variant="secondary" size="lg">
            Ir a Mis compras
          </ButtonLink>
        </div>

        <OrderFacts order={order} showProgress={!isFinal} />
      </div>
    </div>
  )
}
