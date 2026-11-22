import type { ReactNode } from 'react'
import { useParams } from 'react-router'
import { isApiError } from '../../../api/http'
import { useEvent } from '../../../api/queries/events'
import { Poster } from '../../../components/brand/Poster'
import { BackLink } from '../../../components/ui/BackLink'
import { Badge } from '../../../components/ui/Badge'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { formatDateLong, formatRelativeDay, formatTime } from '../../../lib/format'
import { categorySingular } from '../../../lib/labels'
import { EventDetailSkeleton } from '../components/EventDetailSkeleton'
import { EventIcon, type EventIconName } from '../components/EventIcon'
import { EventPurchase } from '../components/EventPurchase'
import { SectorList } from '../components/SectorList'
import { capitalize, eventAvailability, isPast } from '../event-utils'

export function EventDetailPage() {
  const { eventId } = useParams()
  const { data: event, isPending, isError, error, refetch } = useEvent(eventId)

  let content: ReactNode
  if (isPending) {
    content = <EventDetailSkeleton />
  } else if (isError) {
    content =
      isApiError(error) && error.status === 404 ? (
        <EmptyState
          className="mt-6"
          title="No encontramos este evento"
          description="Puede que el enlace esté incompleto o que el organizador lo haya retirado. Busca otras fechas en la cartelera."
          action={
            <ButtonLink to="/" viewTransition variant="secondary">
              Ver la cartelera
            </ButtonLink>
          }
        />
      ) : (
        <ErrorState className="mt-6" title="No pudimos cargar el evento" error={error} onRetry={() => void refetch()} />
      )
  } else {
    const cancelled = event.status === 'cancelled'
    const past = isPast(event)
    const soldOut = eventAvailability(event) === 'soldOut'
    const facts: Array<{ icon: EventIconName; label: string; value: string }> = [
      { icon: 'calendar', label: 'Fecha', value: capitalize(formatDateLong(event.date)) },
      { icon: 'clock', label: 'Hora', value: `${formatTime(event.date)} h` },
      { icon: 'pin', label: 'Lugar', value: event.venue },
      { icon: 'city', label: 'Ciudad', value: event.city },
    ]

    content = (
      <article aria-labelledby="event-title" className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
        <title>{`${event.name} | EntradasYA!`}</title>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Poster event={event} transitionName="event-poster" className="aspect-square w-full rounded-2xl sm:aspect-[4/5]" />
        </div>

        <div className="flex min-w-0 flex-col gap-8">
          <header className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <Badge tone="brand">{categorySingular[event.category]}</Badge>
              {cancelled ? (
                <Badge tone="danger" dot>
                  Cancelado
                </Badge>
              ) : event.status === 'draft' ? (
                <Badge tone="neutral" dot>
                  Borrador
                </Badge>
              ) : soldOut ? (
                <Badge tone="danger" dot>
                  Agotado
                </Badge>
              ) : (
                !past && <Badge tone="accent">{capitalize(formatRelativeDay(event.date))}</Badge>
              )}
            </div>
            <h1 id="event-title" className="text-4xl text-primary-950 sm:text-5xl">
              {event.name}
            </h1>
          </header>

          <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {facts.map((fact) => (
              <div key={fact.label} className="flex gap-3">
                <EventIcon name={fact.icon} className="mt-0.5 text-primary-600" />
                <div className="flex min-w-0 flex-col">
                  <dt className="text-sm text-fg-muted">{fact.label}</dt>
                  <dd className="font-semibold text-fg">{fact.value}</dd>
                </div>
              </div>
            ))}
          </dl>

          <section aria-labelledby="sectors-title" className="overflow-hidden rounded-2xl border border-line bg-white">
            <div className="flex flex-col gap-5 p-5 sm:p-6">
              <h2 id="sectors-title" className="text-2xl">
                Sectores y precios
              </h2>
              <SectorList sectors={event.sectors} inactive={cancelled || past} />
            </div>
            <div aria-hidden="true" className="perforation" />
            <div className="bg-primary-pastel-100 p-5 sm:p-6">
              <EventPurchase event={event} />
            </div>
          </section>

          <section aria-labelledby="about-title" className="flex flex-col gap-3">
            <h2 id="about-title" className="text-2xl">
              Sobre el evento
            </h2>
            <p className="max-w-[60ch] whitespace-pre-line text-fg">{event.description}</p>
          </section>
        </div>
      </article>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <BackLink to="/">Volver a la cartelera</BackLink>
      {content}
    </div>
  )
}
