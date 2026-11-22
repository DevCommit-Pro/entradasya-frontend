import { Skeleton } from '../../../components/ui/Skeleton'

/** Marcador de una tarjeta mientras carga la cartelera. */
export function EventCardSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="aspect-[4/5] rounded-2xl" />
      <div className="flex flex-col gap-2 px-0.5">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  )
}
