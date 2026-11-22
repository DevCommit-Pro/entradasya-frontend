import type { EventCategory } from '../../../api/types'
import { Input } from '../../../components/ui/Input'
import { Select } from '../../../components/ui/Select'
import { cn } from '../../../lib/cn'
import { CATEGORIES, CITIES, categoryLabel } from '../../../lib/labels'
import { EventIcon } from './EventIcon'

interface EventFiltersProps {
  query: string
  onQueryChange: (value: string) => void
  category: EventCategory | undefined
  onCategoryChange: (value: EventCategory | undefined) => void
  city: string | undefined
  onCityChange: (value: string | undefined) => void
}

const chipClasses = (active: boolean) =>
  cn(
    'inline-flex h-9 items-center rounded-full border px-4 text-sm font-semibold transition-colors',
    active
      ? 'border-primary bg-primary text-on-primary'
      : 'border-gray-300 bg-white text-fg hover:border-primary-300 hover:bg-primary-50',
  )

/** Búsqueda por texto, categoría y ciudad de la cartelera. */
export function EventFilters({ query, onQueryChange, category, onCategoryChange, city, onCityChange }: EventFiltersProps) {
  return (
    <div className="flex flex-col gap-4" role="search">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="event-search" className="sr-only">
            Buscar eventos
          </label>
          <EventIcon name="search" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-fg-muted" />
          <Input
            id="event-search"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Artista, equipo, obra o lugar"
            className="pl-11"
            autoComplete="off"
            enterKeyHint="search"
          />
        </div>
        <div className="sm:w-56">
          <label htmlFor="event-city" className="sr-only">
            Ciudad
          </label>
          <Select id="event-city" value={city ?? ''} onChange={(e) => onCityChange(e.target.value || undefined)}>
            <option value="">Todas las ciudades</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div role="group" aria-label="Categoría" className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={!category} onClick={() => onCategoryChange(undefined)} className={chipClasses(!category)}>
          Todo
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => onCategoryChange(category === c ? undefined : c)}
            className={chipClasses(category === c)}
          >
            {categoryLabel[c]}
          </button>
        ))}
      </div>
    </div>
  )
}
