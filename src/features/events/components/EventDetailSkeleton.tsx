import { Skeleton } from '../../../components/ui/Skeleton'

/** Marcador del detalle del evento mientras carga. */
export function EventDetailSkeleton() {
  return (
    <div aria-hidden="true" className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
      <Skeleton className="aspect-square w-full rounded-2xl sm:aspect-[4/5]" />
      <div className="flex flex-col gap-5">
        <Skeleton className="h-6 w-48 rounded-full" />
        <Skeleton className="h-14 w-4/5" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    </div>
  )
}
