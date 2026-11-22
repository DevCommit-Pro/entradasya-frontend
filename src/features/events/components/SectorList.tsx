import type { Sector } from '../../../api/types'
import { Badge } from '../../../components/ui/Badge'
import { cn } from '../../../lib/cn'
import { formatMoney, formatNumber } from '../../../lib/format'
import { sectorAvailability } from '../event-utils'

interface SectorListProps {
  sectors: Sector[]
  /** Evento sin venta (cancelado o pasado): se muestran los precios sin el cupo. */
  inactive?: boolean
}

/** Sectores con precio y cupo restante. La barra muestra la parte del cupo que queda libre. */
export function SectorList({ sectors, inactive = false }: SectorListProps) {
  return (
    <ul className="divide-y divide-line">
      {sectors.map((sector) => {
        const availability = sectorAvailability(sector)
        const soldOut = availability === 'soldOut'
        const left = sector.capacity > 0 ? Math.max(0, sector.available) / sector.capacity : 0

        return (
          <li key={sector.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-2.5 py-4 first:pt-0 last:pb-0">
            <p className={cn('font-semibold', soldOut || inactive ? 'text-fg-muted' : 'text-fg')}>{sector.name}</p>
            <p
              className={cn(
                'font-display text-xl font-bold tracking-tight tabular-nums',
                soldOut || inactive ? 'text-fg-muted' : 'text-primary-950',
              )}
            >
              {formatMoney(sector.price)}
            </p>
            {!inactive && (
              <div className="col-span-2 flex items-center gap-3">
                <div aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={cn('h-full rounded-full', availability === 'low' ? 'bg-warning' : 'bg-primary-500')}
                    style={{ width: `${Math.max(left * 100, soldOut ? 0 : 2)}%` }}
                  />
                </div>
                {soldOut ? (
                  <Badge tone="danger">Agotado</Badge>
                ) : (
                  <span
                    className={cn(
                      'text-sm whitespace-nowrap tabular-nums',
                      availability === 'low' ? 'font-semibold text-fg' : 'text-fg-muted',
                    )}
                  >
                    Quedan {formatNumber(sector.available)}
                  </span>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
