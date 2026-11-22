import { useMemo } from 'react'
import { useWatch, type Control } from 'react-hook-form'
import type { EventCategory } from '../../../api/types'
import { Poster } from '../../../components/brand/Poster'
import { formatDateLong, formatMoney, formatTime } from '../../../lib/format'
import { CATEGORIES } from '../../../lib/labels'
import type { EventFormInput, EventFormValues } from '../schemas'

interface PosterPreviewProps {
  control: Control<EventFormInput, unknown, EventFormValues>
  /** id del evento (o uno fijo al crear): define la variante del motivo del cartel. */
  eventId: string
  /** Texto sobre el nombre en el pie del cartel. */
  caption?: string
}

/** Fecha de muestra mientras no se elige una: dentro de 30 días a las 20:00. */
function sampleDate(): string {
  const d = new Date()
  d.setDate(d.getDate() + 30)
  d.setHours(20, 0, 0, 0)
  return d.toISOString()
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function isCategory(value: string): value is EventCategory {
  return (CATEGORIES as string[]).includes(value)
}

/** Vista previa en vivo del cartel tal como se verá en la cartelera. */
export function PosterPreview({ control, eventId, caption = 'Así se verá en la cartelera' }: PosterPreviewProps) {
  const [name, category, date, venue, city, imageUrl, sectors] = useWatch({
    control,
    name: ['name', 'category', 'date', 'venue', 'city', 'imageUrl', 'sectors'],
  })
  const fallbackDate = useMemo(sampleDate, [])

  const parsed = date ? Date.parse(date) : Number.NaN
  const hasDate = !Number.isNaN(parsed)
  const iso = hasDate ? new Date(parsed).toISOString() : fallbackDate

  const prices = (sectors ?? [])
    .map((s) => (s.price.trim() === '' ? Number.NaN : Number(s.price)))
    .filter((p) => Number.isFinite(p) && p >= 0)
  const minPrice = prices.length ? Math.min(...prices) : null

  const title = name?.trim() || 'Nombre del evento'
  const place = [venue?.trim(), city].filter(Boolean).join(', ')

  return (
    <figure className="flex flex-row gap-4 rounded-2xl bg-primary-50 p-4 lg:flex-col lg:gap-5 lg:p-5">
      <Poster
        event={{
          id: eventId,
          name: title,
          category: category && isCategory(category) ? category : 'concert',
          date: iso,
          venue: venue?.trim() || 'Lugar del evento',
          city: city || 'Ciudad',
          imageUrl: imageUrl ?? null,
        }}
        className="aspect-[3/4] w-28 shrink-0 rounded-xl shadow-md sm:w-36 lg:w-full"
      />
      <figcaption className="flex min-w-0 flex-col gap-1">
        <span className="text-sm text-fg-muted">{caption}</span>
        <span className="font-display text-lg leading-tight font-bold text-balance text-fg lg:text-xl">{title}</span>
        <span className="text-sm text-fg">
          {hasDate ? (
            <>
              {capitalize(formatDateLong(iso))}, {formatTime(iso)}
            </>
          ) : (
            <span className="text-fg-muted">Elige la fecha y la hora</span>
          )}
        </span>
        <span className="text-sm text-fg-muted">{place || 'Elige el lugar y la ciudad'}</span>
        {minPrice !== null && (
          <span className="mt-1 text-sm font-semibold text-primary-800">Desde {formatMoney(minPrice)}</span>
        )}
      </figcaption>
    </figure>
  )
}
