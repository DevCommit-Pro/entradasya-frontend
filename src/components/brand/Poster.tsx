import type { EventCategory, EventItem } from '../../api/types'
import { cn } from '../../lib/cn'
import { dateParts } from '../../lib/format'
import { categorySingular } from '../../lib/labels'

interface PosterProps {
  event: Pick<EventItem, 'id' | 'name' | 'category' | 'date' | 'venue' | 'city' | 'imageUrl'>
  className?: string
  /** Nombre de view-transition para animar el cartel entre la tarjeta y el detalle. */
  transitionName?: string
  /** Oculta los textos (cuando el nombre ya está al lado del cartel). */
  bare?: boolean
}

interface Palette {
  bg: string
  text: string
  muted: string
  motif: string
}

/** Colores por categoría, siempre dentro de la paleta de la marca. */
const palettes: Record<EventCategory, Palette> = {
  concert: { bg: 'bg-primary-900', text: 'text-white', muted: 'text-primary-200', motif: 'text-complement-400' },
  sports: { bg: 'bg-complement-400', text: 'text-primary-950', muted: 'text-primary-900', motif: 'text-primary-800' },
  theater: { bg: 'bg-primary-pastel-200', text: 'text-primary-950', muted: 'text-primary-800', motif: 'text-primary-600' },
  fair: { bg: 'bg-complement-pastel-100', text: 'text-primary-950', muted: 'text-primary-800', motif: 'text-complement-700' },
  talk: { bg: 'bg-primary-600', text: 'text-white', muted: 'text-primary-100', motif: 'text-complement-300' },
}

function hash(text: string): number {
  let h = 0
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}

/** Motivo gráfico de cada categoría, dibujado en SVG. */
function Motif({ category, variant }: { category: EventCategory; variant: number }) {
  const flip = variant % 2 === 1
  const common = {
    viewBox: '0 0 200 200',
    'aria-hidden': true,
    className: cn('absolute size-[78%] opacity-60', flip ? '-top-[14%] -left-[18%]' : '-right-[18%] -bottom-[10%]'),
    fill: 'none',
    stroke: 'currentColor',
  } as const

  switch (category) {
    case 'concert': // ondas de sonido
      return (
        <svg {...common} strokeWidth="7">
          {[30, 52, 74, 96].map((r) => (
            <circle key={r} cx="100" cy="100" r={r} strokeDasharray={r > 60 ? '6 10' : undefined} />
          ))}
        </svg>
      )
    case 'sports': // círculo central de la cancha
      return (
        <svg {...common} strokeWidth="6">
          <circle cx="100" cy="100" r="58" />
          <circle cx="100" cy="100" r="6" fill="currentColor" />
          <path d="M100 0v200" />
          <rect x="4" y="4" width="192" height="192" rx="4" />
        </svg>
      )
    case 'theater': // telón
      return (
        <svg {...common} strokeWidth="6">
          <path d="M10 10c0 80 30 130 80 180M30 10c0 70 25 120 65 170M190 10c0 80-30 130-80 180M170 10c0 70-25 120-65 170" />
          <path d="M5 10h190" strokeWidth="10" />
        </svg>
      )
    case 'fair': // grilla de stands
      return (
        <svg {...common} strokeWidth="0" fill="currentColor">
          {Array.from({ length: 36 }, (_, i) => (
            <rect key={i} x={(i % 6) * 34 + 4} y={Math.floor(i / 6) * 34 + 4} width="20" height="20" rx={i % 4 === 0 ? 10 : 3} />
          ))}
        </svg>
      )
    case 'talk': // comillas de cita
      return (
        <svg {...common} strokeWidth="0" fill="currentColor">
          <path d="M40 150c-10-50 10-90 55-110l8 16c-25 14-35 32-32 52h28v42H40Zm85 0c-10-50 10-90 55-110l8 16c-25 14-35 32-32 52h28v42h-59Z" />
        </svg>
      )
  }
}

/**
 * Cartel del evento. Si el evento trae `imageUrl` se muestra la imagen;
 * si no, se dibuja un cartel tipográfico con los colores de su categoría.
 * El tamaño lo define el contenedor (usa unidades de contenedor `cqw`).
 */
export function Poster({ event, className, transitionName, bare = false }: PosterProps) {
  const style = transitionName ? { viewTransitionName: transitionName } : undefined

  if (event.imageUrl) {
    return (
      <div className={cn('relative overflow-hidden bg-gray-100', className)} style={style}>
        <img src={event.imageUrl} alt="" className="size-full object-cover" loading="lazy" />
      </div>
    )
  }

  const palette = palettes[event.category]
  const variant = hash(event.id) % 4
  const { day, month, weekday } = dateParts(event.date)

  return (
    <div
      className={cn('@container relative isolate overflow-hidden', palette.bg, palette.text, className)}
      style={style}
      role="img"
      aria-label={`Cartel de ${event.name}`}
    >
      <div className={cn('-z-10', palette.motif)}>
        <Motif category={event.category} variant={variant} />
      </div>

      {!bare && (
        <div className="flex size-full flex-col justify-between p-[6cqw]">
          <div className="flex items-start justify-between gap-[4cqw]">
            <p className={cn('text-[4.6cqw] leading-tight font-semibold', palette.muted)}>
              {categorySingular[event.category]}
              <br />
              {event.city}
            </p>
            <p className="text-right font-display leading-[0.85] font-extrabold">
              <span className="block text-[15cqw] tracking-tight tabular-nums">{day}</span>
              <span className="block text-[5cqw]">
                {weekday} {month}
              </span>
            </p>
          </div>
          <div className="flex flex-col gap-[2.5cqw]">
            <p
              className={cn(
                'line-clamp-4 font-display leading-[0.92] font-extrabold tracking-tight text-balance',
                event.name.length > 42 ? 'text-[8.5cqw]' : event.name.length > 24 ? 'text-[10.5cqw]' : 'text-[13cqw]',
              )}
            >
              {event.name}
            </p>
            <p className={cn('truncate text-[4.2cqw] font-medium', palette.muted)}>{event.venue}</p>
          </div>
        </div>
      )}
    </div>
  )
}
