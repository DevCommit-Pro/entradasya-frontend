import { Skeleton } from '../../../components/ui/Skeleton'

/** Esqueleto de la grilla de entradas. */
export function TicketsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <span className="sr-only" role="status">
        Cargando tus entradas
      </span>
      <Skeleton className="h-8 w-40" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-72 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}
