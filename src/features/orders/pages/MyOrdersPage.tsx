import { useMemo } from 'react'
import { useMyOrders } from '../../../api/queries/orders'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { PageHeader } from '../../../components/ui/PageHeader'
import { OrderRow } from '../components/OrderRow'
import { OrdersSkeleton } from '../components/OrdersSkeleton'

/** Historial de compras del cliente, de la más reciente a la más antigua. */
export function MyOrdersPage() {
  const { data, isPending, error, refetch } = useMyOrders()
  const orders = useMemo(() => (data ? [...data].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : []), [data])

  return (
    <section className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <PageHeader
        title="Mis compras"
        description="Cada compra con su estado. Cuando sus entradas están listas, las encuentras en Mis entradas."
      />

      {isPending ? (
        <OrdersSkeleton />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} title="No pudimos cargar tus compras" />
      ) : orders.length === 0 ? (
        <EmptyState
          title="Todavía no compraste entradas"
          description="Elige un concierto, un partido o una obra en la cartelera y tus compras aparecerán aquí."
          action={
            <ButtonLink to="/" viewTransition>
              Ver la cartelera
            </ButtonLink>
          }
        />
      ) : (
        <ul aria-label="Compras" className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-white">
          {orders.map((order) => (
            <OrderRow key={order.id} order={order} />
          ))}
        </ul>
      )}
    </section>
  )
}
