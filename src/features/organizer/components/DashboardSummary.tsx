import { Stat } from '../../../components/ui/Stat'
import { formatDateShort, formatMoney, formatNumber } from '../../../lib/format'
import { isPast, percent } from '../event-utils'
import type { EventWithSales } from '../types'

interface DashboardSummaryProps {
  rows: EventWithSales[]
}

function daysUntil(iso: string): number {
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  return Math.round((start(new Date(iso)) - start(new Date())) / 86_400_000)
}

function inDays(days: number): string {
  if (days <= 0) return 'Hoy'
  if (days === 1) return 'Mañana'
  return `En ${days} días`
}

/** Cifras de todos los eventos del organizador. Los cancelados no suman ingresos ni ventas. */
export function DashboardSummary({ rows }: DashboardSummaryProps) {
  const active = rows.filter((r) => r.event.status !== 'cancelled')
  const revenue = active.reduce((sum, r) => sum + r.stats.revenue, 0)
  const sold = active.reduce((sum, r) => sum + r.stats.ticketsSold, 0)
  const capacity = active.reduce((sum, r) => sum + r.stats.capacity, 0)
  const published = rows.filter((r) => r.event.status === 'published').length
  const drafts = rows.filter((r) => r.event.status === 'draft').length
  const hasCancelled = rows.length > active.length

  const next = rows
    .filter((r) => r.event.status === 'published' && !isPast(r.event.date))
    .sort((a, b) => a.event.date.localeCompare(b.event.date))[0]

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
      <Stat
        className="col-span-2 bg-surface p-5 lg:col-span-1"
        label="Ingresos"
        value={formatMoney(revenue)}
        hint={hasCancelled ? 'Sin contar los eventos cancelados' : 'De todos tus eventos'}
      />
      <Stat
        className="bg-surface p-5"
        label="Entradas vendidas"
        value={formatNumber(sold)}
        hint={`${percent(sold, capacity)} % del cupo total`}
      />
      <Stat
        className="bg-surface p-5"
        label="Eventos publicados"
        value={published}
        hint={drafts === 0 ? 'Sin borradores' : drafts === 1 ? 'y 1 borrador' : `y ${drafts} borradores`}
      />
      <Stat
        className="col-span-2 bg-surface p-5 lg:col-span-1"
        label="Próximo evento"
        value={next ? inDays(daysUntil(next.event.date)) : 'Sin fecha'}
        hint={
          next ? (
            <span className="line-clamp-1">
              {next.event.name}, {formatDateShort(next.event.date)}
            </span>
          ) : (
            'Publica un evento para empezar a vender'
          )
        }
      />
    </dl>
  )
}
