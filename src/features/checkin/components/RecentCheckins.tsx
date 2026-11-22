import type { CheckinRecord } from '../../../api/types'
import { formatTime } from '../../../lib/format'

interface RecentCheckinsProps {
  records: CheckinRecord[]
  className?: string
}

/** Últimos ingresos registrados en el evento, del más reciente al más antiguo. */
export function RecentCheckins({ records, className }: RecentCheckinsProps) {
  const sorted = records.slice().sort((a, b) => b.at.localeCompare(a.at))

  return (
    <section aria-labelledby="door-recent" className={className}>
      <h2 id="door-recent" className="text-xl">
        Últimos ingresos
      </h2>
      {sorted.length === 0 ? (
        <p className="mt-2 max-w-[48ch] text-primary-200">
          Todavía no entró nadie. Cada entrada que registres aparece aquí con su hora.
        </p>
      ) : (
        <ol className="mt-2 divide-y divide-white/10">
          {sorted.map((record) => (
            <li
              key={`${record.code}-${record.at}`}
              className="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-baseline gap-x-3 py-2.5"
            >
              <time dateTime={record.at} className="font-display text-lg font-bold tabular-nums">
                {formatTime(record.at)}
              </time>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{record.holderName}</span>
                <span className="block truncate text-sm text-primary-200">{record.sectorName}</span>
              </span>
              <span className="text-sm tabular-nums text-primary-200">{record.code}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
