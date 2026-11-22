import type { SectorSales } from '../../../api/types'
import { formatMoney } from '../../../lib/format'
import { CapacityMeter } from './CapacityMeter'

interface SectorSalesListProps {
  /** Ventas e ingresos por sector, de las estadísticas de orders. */
  sectors: SectorSales[]
  /** Cupos ocupados (vendidos + reservados) por id de sector, del evento. */
  occupiedById?: ReadonlyMap<string, number>
  muted?: boolean
}

/** Vendidas sobre cupo, precio e ingresos de cada sector; los ocupados se rotulan aparte. */
export function SectorSalesList({ sectors, occupiedById, muted = false }: SectorSalesListProps) {
  return (
    <ul className="flex flex-col gap-5">
      {sectors.map((sector) => (
        <li key={sector.sectorId} className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <div className="flex min-w-0 flex-col">
              <span className="font-semibold text-fg">{sector.sectorName}</span>
              <span className="text-sm text-fg-muted">{formatMoney(sector.price)} por entrada</span>
            </div>
            <span className="font-display text-lg font-bold text-fg tabular-nums">{formatMoney(sector.revenue)}</span>
          </div>
          <CapacityMeter
            sold={sector.sold}
            capacity={sector.capacity}
            occupied={muted ? undefined : occupiedById?.get(sector.sectorId)}
            muted={muted}
          />
        </li>
      ))}
    </ul>
  )
}
