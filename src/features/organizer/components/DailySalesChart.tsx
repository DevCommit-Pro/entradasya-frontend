import type { DailySales } from '../../../api/types'
import { cn } from '../../../lib/cn'
import { formatNumber } from '../../../lib/format'
import { niceTicks } from '../event-utils'

interface DailySalesChartProps {
  days: DailySales[]
}

const LOCALE = 'es-BO'

/** "2026-11-16" → fecha local (sin desfase por zona horaria). */
function localDate(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

function dayLabel(date: Date): string {
  return date.toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '')
}

function monthLabel(date: Date): string {
  return date.toLocaleDateString(LOCALE, { month: 'short' }).replace('.', '')
}

/**
 * Columnas de entradas vendidas por día. Las barras son decorativas para lectores de
 * pantalla: los valores están en una tabla oculta. El último día va en celeste.
 */
export function DailySalesChart({ days }: DailySalesChartProps) {
  const today = new Date()
  const points = days.map((d) => ({ ...d, day: localDate(d.date) }))
  const max = Math.max(0, ...points.map((p) => p.sold))
  const ticks = niceTicks(max)
  const top = ticks[ticks.length - 1] || 1
  const best = points.reduce((a, b) => (b.sold > a.sold ? b : a), points[0])
  const lastIndex = points.length - 1

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-2">
        {/* Eje Y */}
        <div aria-hidden="true" className="relative h-52 pt-6">
          <div className="relative h-full">
            {ticks.map((t) => (
              <span
                key={t}
                className="absolute right-0 translate-y-1/2 text-xs text-fg-muted tabular-nums"
                style={{ bottom: `${(t / top) * 100}%` }}
              >
                {formatNumber(t)}
              </span>
            ))}
          </div>
        </div>

        {/* Área del gráfico */}
        <div aria-hidden="true" className="h-52 pt-6">
          <div className="relative h-full">
            {ticks.map((t) => (
              <span
                key={t}
                className={cn('absolute inset-x-0 h-px', t === 0 ? 'bg-gray-300' : 'bg-gray-100')}
                style={{ bottom: `${(t / top) * 100}%` }}
              />
            ))}
            <div className="absolute inset-0 flex gap-0.5">
              {points.map((p, i) => {
                const pct = (p.sold / top) * 100
                const isLast = i === lastIndex
                // Se rotulan el último día y el mejor, si no quedan pegados (se pisarían en móvil).
                const labeled = p.sold > 0 && (isLast || (p === best && lastIndex - i > 1))
                return (
                  <div key={p.date} className="group relative flex h-full flex-1 items-end justify-center">
                    <div
                      className={cn(
                        'w-full max-w-6 rounded-t-[4px] transition-colors',
                        isLast ? 'bg-accent group-hover:bg-complement-600' : 'bg-primary-500 group-hover:bg-primary-700',
                      )}
                      style={{ height: p.sold > 0 ? `max(${pct}%, 2px)` : 0 }}
                    />
                    {labeled && (
                      <span
                        className="absolute text-xs font-semibold text-fg tabular-nums group-hover:invisible"
                        style={{ bottom: `calc(${pct}% + 4px)` }}
                      >
                        {formatNumber(p.sold)}
                      </span>
                    )}
                    <span
                      className={cn(
                        'pointer-events-none invisible absolute z-10 w-max rounded-lg bg-gray-950 px-2.5 py-1.5 text-xs text-white shadow-lg group-hover:visible',
                        i < 3 ? 'left-0' : i > lastIndex - 3 ? 'right-0' : 'left-1/2 -translate-x-1/2',
                      )}
                      style={{ bottom: `calc(${pct}% + 6px)` }}
                    >
                      <span className="block first-letter:uppercase">{dayLabel(p.day)}</span>
                      <span className="font-semibold">
                        {formatNumber(p.sold)} {p.sold === 1 ? 'entrada' : 'entradas'}
                      </span>
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Eje X */}
        <div aria-hidden="true" className="col-start-2 flex gap-0.5 pt-2">
          {points.map((p, i) => {
            const isToday = i === lastIndex && sameDay(p.day, today)
            const showMonth = i === 0 || p.day.getDate() === 1
            return (
              <div key={p.date} className="flex flex-1 flex-col items-center text-xs leading-tight tabular-nums">
                <span className={cn(i === lastIndex ? 'font-semibold text-fg' : 'text-fg-muted')}>
                  {isToday ? 'Hoy' : p.day.getDate()}
                </span>
                {showMonth && !isToday && <span className="text-fg-muted">{monthLabel(p.day)}</span>}
              </div>
            )
          })}
        </div>
      </div>

      <table className="sr-only">
        <caption>Entradas vendidas por día</caption>
        <thead>
          <tr>
            <th scope="col">Día</th>
            <th scope="col">Entradas vendidas</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.date}>
              <th scope="row">{dayLabel(p.day)}</th>
              <td>{p.sold}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
