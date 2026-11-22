import { useMemo, useState } from 'react'
import { useMyEvents } from '../../../api/queries/events'
import { useSalesStats } from '../../../api/queries/orders'
import { Button } from '../../../components/ui/Button'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { PageHeader } from '../../../components/ui/PageHeader'
import { DashboardSkeleton } from '../components/DashboardSkeleton'
import { DashboardSummary } from '../components/DashboardSummary'
import { EventRow } from '../components/EventRow'
import { StatusFilter, type StatusFilterValue } from '../components/StatusFilter'
import { isPast } from '../event-utils'
import type { EventWithSales } from '../types'

const emptyFilterText: Record<Exclude<StatusFilterValue, 'all'>, string> = {
  published: 'No tienes eventos publicados.',
  draft: 'No tienes borradores.',
  cancelled: 'No tienes eventos cancelados.',
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
      <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

/** Próximos primero (del más cercano al más lejano); después, los que ya pasaron. */
function byRelevance(a: EventWithSales, b: EventWithSales): number {
  const pastA = isPast(a.event.date)
  const pastB = isPast(b.event.date)
  if (pastA !== pastB) return pastA ? 1 : -1
  return pastA ? b.event.date.localeCompare(a.event.date) : a.event.date.localeCompare(b.event.date)
}

export function OrganizerDashboardPage() {
  const events = useMyEvents()
  const stats = useSalesStats()
  const [filter, setFilter] = useState<StatusFilterValue>('all')

  const rows = useMemo<EventWithSales[]>(() => {
    if (!events.data || !stats.data) return []
    const byId = new Map(stats.data.map((s) => [s.eventId, s]))
    return events.data
      .map((event) => {
        const s = byId.get(event.id)
        return s ? { event, stats: s } : null
      })
      .filter((row): row is EventWithSales => row !== null)
      .sort(byRelevance)
  }, [events.data, stats.data])

  const counts = useMemo<Record<StatusFilterValue, number>>(
    () => ({
      all: rows.length,
      published: rows.filter((r) => r.event.status === 'published').length,
      draft: rows.filter((r) => r.event.status === 'draft').length,
      cancelled: rows.filter((r) => r.event.status === 'cancelled').length,
    }),
    [rows],
  )

  const visible = filter === 'all' ? rows : rows.filter((r) => r.event.status === filter)
  const error = events.error ?? stats.error
  const loading = events.isPending || stats.isPending

  const createButton = (
    <ButtonLink to="/organizador/eventos/nuevo" viewTransition>
      <PlusIcon />
      Crear evento
    </ButtonLink>
  )

  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <PageHeader
        title="Mis eventos"
        description="Ventas, cupos e ingresos de cada evento que organizas."
        actions={createButton}
      />

      {error ? (
        <ErrorState
          error={error}
          title="No pudimos cargar tus eventos"
          onRetry={() => {
            void events.refetch()
            void stats.refetch()
          }}
        />
      ) : loading ? (
        <DashboardSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState
          title="Todavía no creaste eventos"
          description="Crea tu primer evento con sus sectores, precios y cupos. Puedes guardarlo como borrador y publicarlo cuando esté listo."
          action={createButton}
        />
      ) : (
        <>
          <DashboardSummary rows={rows} />

          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-2xl">Eventos</h2>
              <StatusFilter value={filter} onChange={setFilter} counts={counts} />
            </div>

            {visible.length === 0 ? (
              <EmptyState
                className="mt-4"
                title={filter === 'all' ? 'Todavía no creaste eventos' : emptyFilterText[filter]}
                action={
                  <Button variant="secondary" size="sm" onClick={() => setFilter('all')}>
                    Ver todos los eventos
                  </Button>
                }
              />
            ) : (
              <>
                <div
                  aria-hidden="true"
                  className="hidden border-b border-line pb-2 text-sm font-semibold text-fg-muted lg:grid lg:grid-cols-[4.5rem_minmax(0,1fr)_7.5rem_11rem_8.5rem_12.5rem] lg:gap-x-6"
                >
                  <span>Fecha</span>
                  <span>Evento</span>
                  <span>Estado</span>
                  <span>Vendidas</span>
                  <span className="text-right">Ingresos</span>
                  <span />
                </div>
                <ul aria-label="Tus eventos" className="flex flex-col [&>li+li]:border-t [&>li+li]:border-line">
                  {visible.map((row) => (
                    <EventRow key={row.event.id} row={row} />
                  ))}
                </ul>
              </>
            )}
          </div>
        </>
      )}
    </section>
  )
}
