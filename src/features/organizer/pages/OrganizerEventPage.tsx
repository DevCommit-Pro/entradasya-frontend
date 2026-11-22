import { useState } from 'react'
import { useParams } from 'react-router'
import { errorMessage, isApiError, isSessionChangedError } from '../../../api/http'
import { useCheckinStats } from '../../../api/queries/checkin'
import { useEvent, useSetEventStatus } from '../../../api/queries/events'
import { useEventSales } from '../../../api/queries/orders'
import { Button } from '../../../components/ui/Button'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { ErrorState } from '../../../components/ui/ErrorState'
import { useToast } from '../../../components/ui/useToast'
import { useSession } from '../../../session/useSession'
import { CancelEventDialog } from '../components/CancelEventDialog'
import { DailySalesChart } from '../components/DailySalesChart'
import { EventNotFound } from '../components/EventNotFound'
import { EventSalesHeader } from '../components/EventSalesHeader'
import { EventSalesSkeleton } from '../components/EventSalesSkeleton'
import { SalesSummary } from '../components/SalesSummary'
import { SectorSalesList } from '../components/SectorSalesList'
import { isDatePast, isPast, occupiedBySector, occupiedTotal } from '../event-utils'

function is404(error: unknown): boolean {
  return isApiError(error) && error.status === 404
}

export function OrganizerEventPage() {
  const { eventId } = useParams()
  const { user } = useSession()
  const toast = useToast()
  const event = useEvent(eventId)
  const sales = useEventSales(eventId)
  const checkin = useCheckinStats(eventId)
  const setStatus = useSetEventStatus()
  const [confirmCancel, setConfirmCancel] = useState(false)

  const notFound =
    is404(event.error) || is404(sales.error) || (event.data && user && event.data.organizerId !== user.id)
  if (notFound) return <EventNotFound />

  function publish(id: string) {
    setStatus.mutate(
      { id, status: 'published' },
      {
        onSuccess: () => toast.show({ title: 'Evento publicado', description: 'Ya está a la venta en la cartelera.' }),
        onError: (error) => {
          if (isSessionChangedError(error)) return
          toast.show({ title: 'No se publicó el evento', description: errorMessage(error), tone: 'error' })
          if (isApiError(error) && error.status === 409) void event.refetch()
        },
      },
    )
  }

  function openCancel() {
    setStatus.reset()
    setConfirmCancel(true)
    // Ventas y reservas cambian a cada rato: se confirma con los cupos del momento.
    void event.refetch()
  }

  function cancel(id: string) {
    setStatus.mutate(
      { id, status: 'cancelled' },
      {
        onSuccess: () => {
          setConfirmCancel(false)
          toast.show({ title: 'Evento cancelado', description: 'Ya no se venden entradas.' })
        },
        // El diálogo queda abierto con el mensaje del servidor; el toast lo confirma.
        onError: (error) => {
          if (isSessionChangedError(error)) return
          toast.show({ title: 'No se canceló el evento', description: errorMessage(error), tone: 'error' })
          if (isApiError(error) && error.status === 409) void event.refetch()
        },
      },
    )
  }

  let content
  if (event.error || sales.error) {
    content = (
      <ErrorState
        error={event.error ?? sales.error}
        title="No pudimos cargar las ventas del evento"
        onRetry={() => {
          void event.refetch()
          void sales.refetch()
        }}
      />
    )
  } else if (!event.data || !sales.data) {
    content = <EventSalesSkeleton />
  } else {
    const e = event.data
    const s = sales.data
    const past = isPast(e.date)
    const editUrl = `/organizador/eventos/${e.id}/editar`
    const hasSales = s.byDay.some((d) => d.sold > 0)
    // Publicar exige fecha futura (§20.4): con la fecha pasada, primero hay que editarla.
    const draftDatePast = e.status === 'draft' && isDatePast(e.date)
    const cancelButton = (
      <Button variant="ghost" onClick={openCancel}>
        Cancelar evento
      </Button>
    )

    const actions =
      e.status === 'draft' ? (
        draftDatePast ? (
          <>
            <ButtonLink to={editUrl} viewTransition>
              Cambiar la fecha
            </ButtonLink>
            {cancelButton}
          </>
        ) : (
          <>
            <Button onClick={() => publish(e.id)} loading={setStatus.isPending}>
              Publicar evento
            </Button>
            <ButtonLink to={editUrl} viewTransition variant="secondary">
              Editar
            </ButtonLink>
            {cancelButton}
          </>
        )
      ) : e.status === 'published' ? (
        <>
          <ButtonLink to={editUrl} viewTransition variant="secondary">
            Editar
          </ButtonLink>
          {!past && (
            <>
              <ButtonLink to={`/eventos/${e.id}`} viewTransition variant="secondary">
                Ver en la cartelera
              </ButtonLink>
              {cancelButton}
            </>
          )}
        </>
      ) : (
        <ButtonLink to={editUrl} viewTransition variant="secondary">
          Ver datos del evento
        </ButtonLink>
      )

    content = (
      <>
        <EventSalesHeader event={e} actions={actions} />

        {e.status === 'cancelled' && (
          <p className="rounded-2xl bg-danger-soft p-5 text-gray-900">
            <strong className="font-semibold">Evento cancelado.</strong> Ya no se venden entradas. Las cifras muestran lo
            vendido hasta la cancelación.
          </p>
        )}
        {e.status === 'draft' && (
          <p className="rounded-2xl bg-primary-50 p-5 text-primary-900">
            <strong className="font-semibold">Borrador.</strong> Nadie lo ve en la cartelera todavía.{' '}
            {draftDatePast
              ? 'Su fecha ya pasó: cámbiala por una fecha futura para poder publicarlo.'
              : 'Publícalo para empezar a vender.'}
          </p>
        )}

        <SalesSummary sales={s} checkin={checkin.data} checkinLoading={checkin.isPending && !checkin.error} />

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section aria-labelledby="ventas-dia" className="flex flex-col gap-5 rounded-2xl border border-line p-5 sm:p-6">
            <div className="flex flex-col gap-1">
              <h2 id="ventas-dia" className="text-xl">
                Ventas por día
              </h2>
              <p className="text-sm text-fg-muted">Entradas vendidas en los últimos 14 días.</p>
            </div>
            {hasSales ? (
              <DailySalesChart days={s.byDay} />
            ) : (
              <p className="rounded-xl bg-surface p-6 text-center text-fg-muted">
                {e.status === 'draft'
                  ? 'Todavía no hay ventas. Publica el evento para empezar a vender.'
                  : 'No hubo ventas en estos 14 días.'}
              </p>
            )}
          </section>

          <section aria-labelledby="ventas-sector" className="flex flex-col gap-5 rounded-2xl border border-line p-5 sm:p-6">
            <div className="flex flex-col gap-1">
              <h2 id="ventas-sector" className="text-xl">
                Ventas por sector
              </h2>
              <p className="text-sm text-fg-muted">Entradas vendidas sobre el cupo de cada sector, con sus ingresos.</p>
            </div>
            <SectorSalesList sectors={s.bySector} occupiedById={occupiedBySector(e)} muted={e.status === 'cancelled'} />
          </section>
        </div>

        <CancelEventDialog
          open={confirmCancel}
          eventName={e.name}
          occupied={occupiedTotal(e)}
          loading={setStatus.isPending}
          error={setStatus.error}
          onClose={() => setConfirmCancel(false)}
          onConfirm={() => cancel(e.id)}
        />
      </>
    )
  }

  return <section className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">{content}</section>
}
