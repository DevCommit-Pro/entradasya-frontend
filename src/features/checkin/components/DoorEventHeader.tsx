import { Link } from 'react-router'
import type { EventItem } from '../../../api/types'
import { eventWhen } from '../scan-code'

interface DoorEventHeaderProps {
  event: EventItem
}

/** Evento en el que se trabaja, con el enlace para cambiarlo. */
export function DoorEventHeader({ event }: DoorEventHeaderProps) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl">{event.name}</h1>
        <p className="mt-1 text-primary-200">
          {eventWhen(event.date)} en {event.venue}, {event.city}
        </p>
      </div>
      <Link
        to="/porteria"
        viewTransition
        className="-mx-1 inline-flex min-h-11 items-center rounded-sm px-1 font-semibold text-complement-300 hover:text-white focus-visible:outline-accent"
      >
        Cambiar evento
      </Link>
    </header>
  )
}
