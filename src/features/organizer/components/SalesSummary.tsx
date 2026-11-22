import type { CheckinStats, SalesStats } from '../../../api/types'
import { Skeleton } from '../../../components/ui/Skeleton'
import { Stat } from '../../../components/ui/Stat'
import { formatMoney, formatNumber } from '../../../lib/format'
import { percent } from '../event-utils'

interface SalesSummaryProps {
  sales: SalesStats
  checkin: CheckinStats | undefined
  checkinLoading: boolean
}

/** Cifras de un evento: ingresos, vendidas, ingresos en puerta y ticket promedio. */
export function SalesSummary({ sales, checkin, checkinLoading }: SalesSummaryProps) {
  const average = sales.ticketsSold > 0 ? Math.round((sales.revenue / sales.ticketsSold) * 100) / 100 : null

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
      <Stat
        className="col-span-2 bg-surface p-5 lg:col-span-1"
        label="Ingresos"
        value={formatMoney(sales.revenue)}
        hint={`${sales.bySector.length} ${sales.bySector.length === 1 ? 'sector' : 'sectores'}`}
      />
      <Stat
        className="bg-surface p-5"
        label="Entradas vendidas"
        value={formatNumber(sales.ticketsSold)}
        hint={`de ${formatNumber(sales.capacity)} (${percent(sales.ticketsSold, sales.capacity)} %)`}
      />
      <Stat
        className="bg-surface p-5"
        label="Ya ingresaron"
        value={checkinLoading ? <Skeleton className="mt-1 h-8 w-20" /> : checkin ? formatNumber(checkin.entered) : '—'}
        hint={
          checkinLoading
            ? 'Cargando la portería'
            : checkin
              ? `de ${formatNumber(checkin.issued)} entradas emitidas`
              : 'No pudimos cargar la portería'
        }
      />
      <Stat
        className="col-span-2 bg-surface p-5 lg:col-span-1"
        label="Ticket promedio"
        value={average === null ? '—' : formatMoney(average)}
        hint={average === null ? 'Aparece con la primera venta' : 'Por entrada vendida'}
      />
    </dl>
  )
}
