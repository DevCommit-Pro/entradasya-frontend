import type { Sector } from '../../../api/types'
import { cn } from '../../../lib/cn'
import { formatMoney, formatNumber } from '../../../lib/format'
import { StepLegend } from './StepLegend'

interface SectorPickerProps {
  sectors: Sector[]
  value: string
  onChange: (sectorId: string) => void
  disabled?: boolean
  error?: string
}

/** Cupo bajo a partir del cual se avisa "Últimas N". */
const LOW_STOCK = 20

function availability(available: number): string {
  if (available <= LOW_STOCK) return available === 1 ? 'Última entrada' : `Últimas ${available}`
  return `${formatNumber(available)} disponibles`
}

/** Paso 1: elegir el sector. Radio cards con precio y disponibilidad. */
export function SectorPicker({ sectors, value, onChange, disabled, error }: SectorPickerProps) {
  return (
    <fieldset className="flex flex-col gap-4" aria-describedby={error ? 'sector-error' : undefined}>
      <StepLegend number={1}>Elige el sector</StepLegend>
      <div className="grid gap-3 sm:grid-cols-2">
        {sectors.map((sector) => {
          const soldOut = sector.available === 0
          return (
            <label
              key={sector.id}
              className={cn(
                'relative flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-line bg-white p-4 transition-colors',
                'hover:border-primary-300',
                'has-[:checked]:border-primary-600 has-[:checked]:bg-primary-pastel-100',
                'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
                soldOut && 'cursor-not-allowed border-dashed bg-gray-50 hover:border-line [&>span:first-of-type]:invisible',
              )}
            >
              <input
                type="radio"
                name="sectorId"
                value={sector.id}
                checked={value === sector.id}
                onChange={() => onChange(sector.id)}
                disabled={disabled || soldOut}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-5 shrink-0 items-center justify-center rounded-full border-2',
                  value === sector.id ? 'border-primary bg-primary' : 'border-gray-300 bg-white',
                )}
              >
                {value === sector.id && <span className="size-2 animate-pop rounded-full bg-white" />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={cn('font-semibold', soldOut ? 'text-fg-muted' : 'text-fg')}>{sector.name}</span>
                {soldOut ? (
                  <span className="text-sm font-semibold text-fg-muted">Agotado</span>
                ) : (
                  <span className={cn('text-sm', sector.available <= LOW_STOCK ? 'font-semibold text-primary-700' : 'text-fg-muted')}>
                    {availability(sector.available)}
                  </span>
                )}
              </span>
              <span
                className={cn(
                  'font-display text-2xl font-extrabold tracking-tight whitespace-nowrap tabular-nums',
                  soldOut ? 'text-gray-500 line-through decoration-2' : 'text-primary',
                )}
              >
                {formatMoney(sector.price)}
              </span>
            </label>
          )
        })}
      </div>
      {error && (
        <p id="sector-error" className="text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  )
}
