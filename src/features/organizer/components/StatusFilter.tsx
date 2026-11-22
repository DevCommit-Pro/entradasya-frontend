import type { EventStatus } from '../../../api/types'
import { cn } from '../../../lib/cn'

export type StatusFilterValue = EventStatus | 'all'

const options: Array<{ value: StatusFilterValue; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 'published', label: 'Publicados' },
  { value: 'draft', label: 'Borradores' },
  { value: 'cancelled', label: 'Cancelados' },
]

interface StatusFilterProps {
  value: StatusFilterValue
  onChange: (value: StatusFilterValue) => void
  counts: Record<StatusFilterValue, number>
}

/** Chips para filtrar la lista de eventos por estado. */
export function StatusFilter({ value, onChange, counts }: StatusFilterProps) {
  return (
    <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors',
              selected
                ? 'border-primary bg-primary text-on-primary focus-visible:outline-accent'
                : 'border-line bg-white text-fg hover:border-primary-300 hover:bg-primary-50',
            )}
          >
            {option.label}
            <span className={cn('tabular-nums', selected ? 'text-primary-200' : 'text-fg-muted')}>{counts[option.value]}</span>
          </button>
        )
      })}
    </div>
  )
}
