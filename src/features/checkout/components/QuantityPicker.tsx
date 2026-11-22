import { MAX_TICKETS_PER_ORDER } from '../../../lib/labels'
import { StepLegend } from './StepLegend'

interface QuantityPickerProps {
  value: number
  /** Máximo permitido: el menor entre 6 y el cupo del sector. */
  max: number
  onChange: (quantity: number) => void
  disabled?: boolean
}

const roundButton =
  'flex size-12 items-center justify-center rounded-full border-2 border-primary-200 bg-white text-primary-800 transition-colors hover:border-primary-500 hover:bg-primary-50 disabled:pointer-events-none disabled:opacity-40 active:scale-95'

/** Paso 2: cuántas entradas (de 1 a `max`). */
export function QuantityPicker({ value, max, onChange, disabled }: QuantityPickerProps) {
  const limitedBySector = max < MAX_TICKETS_PER_ORDER

  return (
    <fieldset className="flex flex-col gap-4">
      <StepLegend number={2}>Elige cuántas entradas</StepLegend>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-4">
          <button
            type="button"
            className={roundButton}
            onClick={() => onChange(value - 1)}
            disabled={disabled || value <= 1}
            aria-label="Quitar una entrada"
          >
            <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5">
              <path d="M5 10h10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
          <output
            aria-live="polite"
            aria-label={`${value} ${value === 1 ? 'entrada' : 'entradas'}`}
            className="min-w-[2ch] text-center font-display text-4xl font-extrabold tabular-nums text-fg"
          >
            {value}
          </output>
          <button
            type="button"
            className={roundButton}
            onClick={() => onChange(value + 1)}
            disabled={disabled || value >= max}
            aria-label="Agregar una entrada"
          >
            <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5">
              <path d="M5 10h10M10 5v10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <p className="flex flex-col text-sm text-fg-muted">
          <span>Máximo {MAX_TICKETS_PER_ORDER} entradas por compra</span>
          {limitedBySector && (
            <span className="font-semibold text-primary-700">
              {max === 1 ? 'Queda 1 en este sector' : `Quedan ${max} en este sector`}
            </span>
          )}
        </p>
      </div>
    </fieldset>
  )
}
