import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useMyTickets } from '../../../api/queries/tickets'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { PageHeader } from '../../../components/ui/PageHeader'
import { TicketSection } from '../components/TicketSection'
import { TicketsSkeleton } from '../components/TicketsSkeleton'
import { groupTickets } from '../group-tickets'

/** Parámetro para ver solo las entradas de una compra: /mis-entradas?orden=o-1001 */
const ORDER_PARAM = 'orden'

function count(n: number): string {
  return n === 1 ? '1 entrada' : `${n} entradas`
}

/** Mis entradas: próximas y pasadas, cada una con su QR. */
export function MyTicketsPage() {
  const [params] = useSearchParams()
  const orderId = params.get(ORDER_PARAM)
  const { data, isPending, error, refetch } = useMyTickets()

  const filtered = useMemo(() => (data && orderId ? data.filter((t) => t.orderId === orderId) : (data ?? [])), [data, orderId])
  const groups = useMemo(() => groupTickets(filtered), [filtered])
  const showingOrder = Boolean(orderId) && filtered.length > 0

  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6 sm:py-14">
      <PageHeader
        title="Mis entradas"
        description={
          showingOrder ? (
            <>
              Estás viendo las {count(filtered.length)} de una compra.{' '}
              <Link to="/mis-entradas" viewTransition>
                Ver todas mis entradas
              </Link>
            </>
          ) : (
            'Abre una entrada para mostrar su QR en la puerta o descargarla en PDF.'
          )
        }
      />

      {isPending ? (
        <TicketsSkeleton />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} title="No pudimos cargar tus entradas" />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={orderId ? 'Esta compra todavía no tiene entradas' : 'Todavía no tienes entradas'}
          description={
            orderId
              ? 'Las entradas aparecen aquí cuando la compra termina de emitirlas. Revisa en qué estado está.'
              : 'Cuando compres, tus entradas con su QR aparecerán aquí. Elige un evento en la cartelera.'
          }
          action={
            orderId ? (
              <ButtonLink to={`/compras/${orderId}`} viewTransition>
                Ver el estado de la compra
              </ButtonLink>
            ) : (
              <ButtonLink to="/" viewTransition>
                Ver la cartelera
              </ButtonLink>
            )
          }
        />
      ) : (
        <>
          {groups.upcoming.length > 0 && <TicketSection id="proximas" title="Próximas" tickets={groups.upcoming} />}
          {groups.past.length > 0 && <TicketSection id="pasadas" title="Pasadas" tickets={groups.past} />}
        </>
      )}
    </section>
  )
}
