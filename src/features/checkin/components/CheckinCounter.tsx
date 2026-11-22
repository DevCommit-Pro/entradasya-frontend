import type { CheckinStats } from '../../../api/types'
import { cn } from '../../../lib/cn'
import { formatNumber } from '../../../lib/format'

interface CheckinCounterProps {
  stats: CheckinStats
  className?: string
}

/** Cuántas personas entraron de todas las que tienen entrada. Se actualiza solo. */
export function CheckinCounter({ stats, className }: CheckinCounterProps) {
  const { entered, issued } = stats
  const ratio = issued > 0 ? Math.min(entered / issued, 1) : 0
  const missing = Math.max(issued - entered, 0)

  return (
    <section aria-label="Ingresos" className={cn('rounded-2xl bg-primary-900 p-4 sm:p-5', className)}>
      <p className="flex flex-wrap items-baseline gap-x-2 font-display font-extrabold">
        <span className="text-base font-sans font-semibold text-primary-100">Ingresaron</span>
        {/* La cifra salta cuando cambia: responde al ingreso recién registrado. */}
        <span key={entered} className="animate-pop text-5xl tabular-nums lg:text-6xl">
          {formatNumber(entered)}
        </span>
        <span className="text-2xl text-primary-200 tabular-nums">de {formatNumber(issued)}</span>
      </p>

      <div aria-hidden="true" className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full origin-left rounded-full bg-white transition-transform duration-500 ease-out-quart"
          style={{ transform: `scaleX(${ratio})` }}
        />
      </div>

      <p className="mt-2 text-sm text-primary-200">
        {issued === 0
          ? 'Todavía no hay entradas vendidas para este evento.'
          : missing === 0
            ? 'Ya entraron todas las personas con entrada.'
            : `Faltan ${formatNumber(missing)} por entrar (${Math.round(ratio * 100)} %).`}
      </p>
    </section>
  )
}
