import { cn } from '../../../lib/cn'

export type EventIconName = 'calendar' | 'clock' | 'pin' | 'city' | 'search' | 'info'

interface EventIconProps {
  name: EventIconName
  className?: string
}

const paths: Record<EventIconName, string> = {
  calendar: 'M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-12ZM4 10h16M8.5 3v4M15.5 3v4',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5V12l3 2',
  pin: 'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11ZM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  city: 'M4 20V9l5-3v14M9 20V4l7 3v13M16 20v-8l4 2v6M3 20h18M12 9.5v.01M12 13v.01M12 16.5v.01',
  search: 'M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM16 16l5 5',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5.5M12 7.5v.01',
}

/** Íconos de línea de la cartelera y el detalle. Siempre decorativos: el texto va al lado. */
export function EventIcon({ name, className }: EventIconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('size-5 shrink-0', className)}>
      <path d={paths[name]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
