import { useEvents } from '../../../api/queries/events'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { Skeleton } from '../../../components/ui/Skeleton'
import { DoorEventRow } from '../components/DoorEventRow'
import { isToday } from '../scan-code'

/** Portería: el portero elige el evento en el que trabaja. Los de hoy van primero. */
export function DoorEventsPage() {
  const { data: events, isPending, isError, error, refetch } = useEvents()

  const today = events?.filter((e) => isToday(e.date)) ?? []
  const upcoming = events?.filter((e) => !isToday(e.date)) ?? []

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
      <h1 className="text-3xl sm:text-4xl">¿En qué evento trabajas hoy?</h1>
      <p className="mt-2 max-w-[60ch] text-primary-200">Elige el evento para empezar a registrar ingresos.</p>

      {isPending ? (
        <div className="mt-8 flex flex-col gap-3" aria-busy="true">
          <span className="sr-only">Cargando eventos</span>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[4.5rem] rounded-2xl opacity-10" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          className="mt-8"
          title="No pudimos cargar los eventos"
          error={error}
          onRetry={() => void refetch()}
        />
      ) : events.length === 0 ? (
        <EmptyState
          className="mt-8"
          title="No hay eventos publicados"
          description="Cuando un organizador publique un evento, aparece aquí. Actualiza la lista para revisar de nuevo."
          action={
            <Button variant="brand" onClick={() => void refetch()}>
              Actualizar lista
            </Button>
          }
        />
      ) : (
        <>
          <section aria-labelledby="door-today" className="mt-8">
            <h2 id="door-today" className="text-xl">
              Hoy
            </h2>
            {today.length > 0 ? (
              <ul className="mt-3 flex flex-col gap-3">
                {today.map((event) => (
                  <DoorEventRow key={event.id} event={event} today />
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-primary-200">
                Hoy no hay eventos. Si trabajas en uno de los próximos, elígelo abajo.
              </p>
            )}
          </section>

          {upcoming.length > 0 && (
            <section aria-labelledby="door-upcoming" className="mt-10">
              <h2 id="door-upcoming" className="text-xl">
                Próximos
              </h2>
              <ul className="mt-3 flex flex-col gap-2">
                {upcoming.map((event) => (
                  <DoorEventRow key={event.id} event={event} today={false} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
