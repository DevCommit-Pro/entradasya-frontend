import { Skeleton } from '../../../components/ui/Skeleton'

/** Esqueleto de la lista de compras. */
export function OrdersSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col divide-y divide-line rounded-2xl border border-line">
      <span className="sr-only" role="status">
        Cargando tus compras
      </span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-5 p-5">
          <Skeleton className="size-16 shrink-0 rounded-xl" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <Skeleton className="hidden h-8 w-24 sm:block" />
        </div>
      ))}
    </div>
  )
}
