import { Link } from 'react-router'
import type { EventItem } from '../../../api/types'
import { cn } from '../../../lib/cn'
import { dateParts, formatTime } from '../../../lib/format'
import { DoorIcon } from './DoorIcon'

interface DoorEventRowProps {
  event: EventItem
  /** El evento es hoy: la fila se destaca como una entrada blanca. */
  today: boolean
}

/**
 * Evento elegible en la portería, con forma de entrada: talón con la fecha,
 * troquel vertical con muescas y el nombre del evento.
 */
export function DoorEventRow({ event, today }: DoorEventRowProps) {
  const { day, month } = dateParts(event.date)
  const time = formatTime(event.date)

  return (
    <li>
      <Link
        to={`/porteria/${event.id}`}
        viewTransition
        className={cn(
          'group relative flex min-h-[4.5rem] items-stretch rounded-2xl no-underline focus-visible:outline-accent',
          today
            ? 'bg-white text-gray-950 hover:bg-primary-50 hover:text-gray-950'
            : 'border border-white/10 bg-white/5 text-white hover:bg-white/10 hover:text-white',
        )}
      >
        <span
          className={cn(
            'flex w-20 shrink-0 flex-col items-center justify-center py-3 font-display leading-none sm:w-28',
            today ? 'text-primary-800' : 'text-primary-100',
          )}
        >
          {today ? (
            <>
              <span className="text-sm font-bold">Hoy</span>
              <span className="mt-1 text-2xl font-extrabold tabular-nums sm:text-3xl">{time}</span>
            </>
          ) : (
            <>
              <span className="text-2xl font-extrabold tabular-nums sm:text-3xl">{day}</span>
              <span className="mt-1 text-sm font-bold">{month}</span>
            </>
          )}
        </span>

        {/* Troquel entre el talón y el cuerpo, con una muesca arriba y otra abajo. */}
        <span aria-hidden="true" className="relative w-0 shrink-0">
          <span
            className={cn(
              'absolute inset-y-3 left-0 border-l-2 border-dashed',
              today ? 'border-gray-300' : 'border-white/20',
            )}
          />
          <span className="absolute -top-px left-0 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-950" />
          <span className="absolute -bottom-px left-0 size-3 -translate-x-1/2 translate-y-1/2 rounded-full bg-primary-950" />
        </span>

        <span className="flex min-w-0 flex-1 items-center gap-3 py-3 pr-4 pl-4">
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg leading-snug font-extrabold sm:text-xl">{event.name}</span>
            <span className={cn('mt-0.5 block text-sm', today ? 'text-gray-700' : 'text-primary-200')}>
              {today ? event.venue : `${time}, ${event.venue}`}
            </span>
            <span className={cn('block text-sm', today ? 'text-gray-700' : 'text-primary-200')}>{event.city}</span>
          </span>
          <DoorIcon
            name="chevron"
            className={cn(
              'size-5 transition-transform group-hover:translate-x-0.5',
              today ? 'text-primary-700' : 'text-primary-300',
            )}
          />
        </span>
      </Link>
    </li>
  )
}
