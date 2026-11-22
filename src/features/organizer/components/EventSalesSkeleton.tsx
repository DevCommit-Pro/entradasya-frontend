import { Skeleton } from '../../../components/ui/Skeleton'

/** Esqueleto de la página de ventas de un evento. */
export function EventSalesSkeleton() {
  return (
    <div className="flex flex-col gap-10" aria-busy="true">
      <span className="sr-only" role="status">
        Cargando las ventas del evento
      </span>
      <div className="flex flex-col gap-5">
        <Skeleton className="h-5 w-28" />
        <div className="flex gap-4 sm:gap-8">
          <Skeleton className="aspect-[3/4] w-22 shrink-0 rounded-xl sm:w-36" />
          <div className="flex flex-1 flex-col gap-3 pt-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
          </div>
        </div>
      </div>
      <Skeleton className="h-32 rounded-2xl" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  )
}
