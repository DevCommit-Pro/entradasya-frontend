import { Skeleton } from '../../../components/ui/Skeleton'

/** Esqueleto de la página de compra mientras carga el evento. */
export function CheckoutSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]" aria-busy="true">
      <span className="sr-only" role="status">
        Cargando el evento
      </span>
      <div className="flex flex-col gap-8">
        <Skeleton className="h-10 w-3/4" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
        <Skeleton className="h-16 w-64" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
      <Skeleton className="hidden h-[34rem] rounded-2xl lg:block" />
    </div>
  )
}
