import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { isApiError } from '../../../api/http'
import { useCreateEvent, useEvent, useUpdateEvent } from '../../../api/queries/events'
import type { EventInput, EventItem } from '../../../api/types'
import { BackLink } from '../../../components/ui/BackLink'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { ErrorState } from '../../../components/ui/ErrorState'
import { PageHeader } from '../../../components/ui/PageHeader'
import { useToast } from '../../../components/ui/useToast'
import { useSession } from '../../../session/useSession'
import { EventForm } from '../components/EventForm'
import { EventFormSkeleton } from '../components/EventFormSkeleton'
import { EventNotFound } from '../components/EventNotFound'
import type { SaveIntent } from '../types'

const confirmation: Record<SaveIntent, { title: string; description: string }> = {
  publish: { title: 'Evento publicado', description: 'Ya está a la venta en la cartelera.' },
  draft: { title: 'Borrador guardado', description: 'Publícalo cuando esté listo.' },
  update: { title: 'Cambios guardados', description: 'El evento ya muestra los datos nuevos.' },
}

export function EventFormPage() {
  const { eventId } = useParams()
  const isEdit = Boolean(eventId)
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useSession()

  const query = useEvent(eventId)
  const create = useCreateEvent()
  const update = useUpdateEvent(eventId ?? '')
  const mutation = isEdit ? update : create
  const [intent, setIntent] = useState<SaveIntent | null>(null)

  function save(input: EventInput, nextIntent: SaveIntent) {
    setIntent(nextIntent)
    mutation.mutate(input, {
      onSuccess: (saved: EventItem) => {
        toast.show(confirmation[nextIntent])
        void navigate(`/organizador/eventos/${saved.id}`, { viewTransition: true })
      },
      // Un 409 dice que el evento cambió (ventas, reservas o estado): se recarga para
      // bloquear los campos que correspondan, sin perder lo que se escribió.
      onError: (error) => {
        if (isEdit && isApiError(error) && error.status === 409) void query.refetch()
      },
    })
  }

  const event = query.data
  const notFound =
    (isApiError(query.error) && query.error.status === 404) || (event && user && event.organizerId !== user.id)
  if (isEdit && notFound) return <EventNotFound />

  const cancelled = event?.status === 'cancelled'
  const title = !isEdit ? 'Crear evento' : cancelled ? 'Datos del evento' : 'Editar evento'

  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <PageHeader
        back={<BackLink to="/organizador">Mis eventos</BackLink>}
        title={title}
        description={
          isEdit
            ? event?.name
            : 'Completa los datos y los sectores. Puedes guardarlo como borrador y publicarlo cuando esté listo.'
        }
      />

      {cancelled && (
        <div className="flex flex-col items-start gap-3 rounded-2xl bg-danger-soft p-5 text-gray-900 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-[60ch]">
            <strong className="font-semibold">Este evento está cancelado.</strong> Sus datos quedan como referencia y ya
            no se pueden cambiar. Para volver a vender, crea un evento nuevo.
          </p>
          <ButtonLink to={`/organizador/eventos/${event.id}`} viewTransition variant="secondary" size="sm">
            Ver ventas del evento
          </ButtonLink>
        </div>
      )}

      {isEdit && query.isPending ? (
        <EventFormSkeleton />
      ) : isEdit && query.error ? (
        <ErrorState error={query.error} title="No pudimos cargar el evento" onRetry={() => void query.refetch()} />
      ) : (
        <EventForm
          key={event?.id ?? 'nuevo'}
          event={event}
          readOnly={cancelled}
          pendingIntent={mutation.isPending ? intent : null}
          error={mutation.error}
          onSave={save}
        />
      )}
    </section>
  )
}
