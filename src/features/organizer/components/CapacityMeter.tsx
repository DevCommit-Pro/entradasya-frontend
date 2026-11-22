import { Badge } from '../../../components/ui/Badge'
import { cn } from '../../../lib/cn'
import { formatNumber } from '../../../lib/format'
import { percent } from '../event-utils'

interface CapacityMeterProps {
  /** Entradas vendidas, según las estadísticas de orders (nunca `capacity − available`). */
  sold: number
  capacity: number
  /**
   * Cupos ocupados: vendidos + reservados (`capacity − available`). Si supera a
   * `sold`, la diferencia se dibuja como un tramo más claro y se rotula aparte.
   */
  occupied?: number
  /** Atenúa la barra (evento cancelado). */
  muted?: boolean
  className?: string
}

/** Entradas vendidas sobre el cupo, con barra y porcentaje; opcionalmente, los cupos ocupados. */
export function CapacityMeter({ sold, capacity, occupied, muted = false, className }: CapacityMeterProps) {
  const pct = percent(sold, capacity)
  const showOccupied = occupied !== undefined && occupied > sold
  const taken = showOccupied ? occupied : sold
  const takenPct = percent(taken, capacity)
  const soldOut = capacity > 0 && taken >= capacity
  const almost = !soldOut && takenPct >= 90

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="tabular-nums">
          <span className="font-semibold text-fg">{formatNumber(sold)}</span>
          <span className="text-fg-muted"> de {formatNumber(capacity)}</span>
        </span>
        {soldOut && !muted ? (
          <Badge tone="warning" className="text-xs">
            Agotado
          </Badge>
        ) : almost && !muted ? (
          <Badge tone="warning" className="text-xs">
            Casi agotado
          </Badge>
        ) : (
          <span className="font-semibold text-fg-muted tabular-nums">{pct} %</span>
        )}
      </div>
      <div
        role="meter"
        aria-label="Cupo vendido"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={
          showOccupied
            ? `${pct} % vendido; ${takenPct} % ocupado entre vendidos y reservados`
            : `${pct} % vendido`
        }
        className="relative h-2 overflow-hidden rounded-full bg-primary-100"
      >
        {showOccupied && (
          <div
            className={cn('absolute inset-y-0 left-0 rounded-full', muted ? 'bg-gray-300' : 'bg-primary-300')}
            style={{ width: `${Math.max(takenPct, 2)}%` }}
          />
        )}
        <div
          className={cn('relative h-full rounded-full', muted ? 'bg-gray-400' : 'bg-primary-600')}
          style={{ width: `${sold > 0 ? Math.max(pct, 2) : 0}%` }}
        />
      </div>
      {showOccupied && (
        <p className="flex items-center gap-1.5 text-xs text-fg-muted">
          <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', muted ? 'bg-gray-300' : 'bg-primary-300')} />
          <span>
            <span className="tabular-nums">{formatNumber(occupied)}</span> ocupados (vendidos + reservados)
          </span>
        </p>
      )}
    </div>
  )
}
