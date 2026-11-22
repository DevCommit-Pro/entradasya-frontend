import { Skeleton } from '../../../components/ui/Skeleton'

/** Esqueleto del panel mientras cargan los eventos y las ventas. */
export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true">
      <span className="sr-only" role="status">
        Cargando tus eventos
      </span>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={i === 0 || i === 3 ? 'col-span-2 bg-surface p-5 lg:col-span-1' : 'bg-surface p-5'}>
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-3 h-9 w-32" />
            <Skeleton className="mt-2 h-4 w-40" />
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-9 w-28 rounded-full" />
        ))}
      </div>
      <div className="flex flex-col gap-6">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="h-24 w-15 shrink-0 rounded-xl" />
            <div className="flex flex-1 flex-col gap-2 pt-1">
              <Skeleton className="h-5 w-3/5" />
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="mt-2 h-2 w-full max-w-md rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
