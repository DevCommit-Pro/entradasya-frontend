import { Skeleton } from '../../../components/ui/Skeleton'

/** Marcador del evento destacado mientras carga. */
export function FeaturedEventSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="grid overflow-hidden rounded-2xl bg-white sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)_minmax(0,17.5rem)]"
    >
      <div className="p-4 pb-0 sm:p-5 sm:pr-0">
        <Skeleton className="aspect-square rounded-xl sm:aspect-[4/5]" />
      </div>
      <div className="flex flex-col gap-4 p-5 sm:p-6 lg:py-8">
        <Skeleton className="h-6 w-40 rounded-full" />
        <Skeleton className="h-10 w-4/5" />
        <Skeleton className="h-5 w-3/5" />
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-16 w-full" />
      </div>
      <div className="flex flex-col justify-center gap-4 bg-gray-50 p-5 sm:col-span-2 sm:p-6 lg:col-span-1">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-13 w-full rounded-full" />
      </div>
    </div>
  )
}
