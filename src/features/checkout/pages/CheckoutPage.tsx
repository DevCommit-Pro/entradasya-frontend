import { useState } from 'react'
import { useParams } from 'react-router'
import { isApiError } from '../../../api/http'
import { useEvent } from '../../../api/queries/events'
import { ErrorState } from '../../../components/ui/ErrorState'
import { formatDateLong } from '../../../lib/format'
import { CheckoutForm } from '../components/CheckoutForm'
import { CheckoutSkeleton } from '../components/CheckoutSkeleton'
import { CheckoutUnavailable } from '../components/CheckoutUnavailable'

/** Compra de entradas: sector, cantidad, tarjeta y progreso del pago. */
export function CheckoutPage() {
  const { eventId } = useParams()
  const { data: event, isPending, error, refetch } = useEvent(eventId)
  // Con un intento enviado, el formulario no se desmonta aunque el evento se
  // refresque con error, se agote o cambie: perderlo perdería la clave del
  // intento y la posibilidad de reintentarlo sin cobrar dos veces (§21.2).
  const [purchaseStarted, setPurchaseStarted] = useState(false)
  const keepForm = purchaseStarted && event !== undefined

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-0 sm:px-6 sm:pt-8 lg:pb-16">
      {keepForm ? (
        <CheckoutForm event={event} onPurchaseStart={() => setPurchaseStarted(true)} />
      ) : isPending ? (
        <CheckoutSkeleton />
      ) : error ? (
        isApiError(error) && error.status === 404 ? (
          <CheckoutUnavailable
            title="No encontramos este evento"
            description="Puede que el enlace esté incompleto o que el evento se haya retirado. Busca otro en la cartelera."
          />
        ) : (
          <ErrorState error={error} onRetry={() => void refetch()} title="No pudimos cargar el evento" />
        )
      ) : event.status !== 'published' ? (
        <CheckoutUnavailable
          title={event.status === 'cancelled' ? 'Este evento se canceló' : 'Este evento todavía no está a la venta'}
          description={
            event.status === 'cancelled'
              ? 'El organizador canceló el evento, así que ya no vende entradas. Mira otros eventos en la cartelera.'
              : 'Cuando el organizador lo publique vas a poder comprar entradas. Mientras tanto, mira la cartelera.'
          }
        />
      ) : Date.parse(event.date) < Date.now() ? (
        <CheckoutUnavailable
          title="Este evento ya pasó"
          description={`${event.name} fue el ${formatDateLong(event.date)}. Mira los próximos eventos en la cartelera.`}
        />
      ) : event.sectors.every((s) => s.available === 0) ? (
        <CheckoutUnavailable
          title="Agotado"
          description={`Ya no quedan entradas para ${event.name}. Mira otros eventos en la cartelera.`}
        />
      ) : (
        <CheckoutForm event={event} onPurchaseStart={() => setPurchaseStarted(true)} />
      )}
    </div>
  )
}
