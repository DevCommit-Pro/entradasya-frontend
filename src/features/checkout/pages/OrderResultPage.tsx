import { useParams } from 'react-router'
import { isApiError, isSessionChangedError } from '../../../api/http'
import { useOrder } from '../../../api/queries/orders'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { Skeleton } from '../../../components/ui/Skeleton'
import { orderPresentation } from '../../../lib/labels'
import { OrderOutcome } from '../components/OrderOutcome'
import { PaidResult } from '../components/PaidResult'

/**
 * Resultado de una compra (§21.3–§21.4). Consulta la orden cada 2 s mientras
 * no termine (30 s como máximo) y muestra lo que dice `orderPresentation`.
 * Recargar esta página nunca vuelve a comprar: solo hace GET.
 */
export function OrderResultPage() {
  const { orderId } = useParams()
  const { data: order, isPending, error, refetch, isPolling, pollingExpired, refreshError, checkAgain } = useOrder(
    orderId,
    { poll: true },
  )

  if (error && isSessionChangedError(error)) return null

  const presentation = order ? orderPresentation(order) : null

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      {order && presentation ? (
        presentation.showTickets && presentation.isFinal ? (
          <PaidResult order={order} presentation={presentation} />
        ) : (
          <OrderOutcome
            order={order}
            presentation={presentation}
            isPolling={isPolling}
            pollingExpired={pollingExpired}
            refreshError={refreshError}
            onCheckAgain={checkAgain}
          />
        )
      ) : isPending ? (
        <div className="grid items-center gap-10 lg:grid-cols-2" aria-busy="true">
          <span className="sr-only" role="status">
            Cargando la compra
          </span>
          <Skeleton className="mx-auto h-56 w-full max-w-sm rounded-2xl" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        </div>
      ) : isApiError(error) && (error.status === 404 || error.status === 403) ? (
        <EmptyState
          className="mx-auto max-w-2xl"
          title="No encontramos la compra"
          description="Puede que el enlace esté incompleto o que la compra sea de otra cuenta. Búscala en tu historial."
          action={
            <ButtonLink to="/mis-compras" viewTransition variant="brand">
              Ir a Mis compras
            </ButtonLink>
          }
        />
      ) : (
        <ErrorState error={error} onRetry={() => void refetch()} title="No pudimos cargar la compra" />
      )}
    </section>
  )
}
