import { Skeleton } from '../../../components/ui/Skeleton'

/** Esqueleto del formulario mientras carga el evento a editar. */
export function EventFormSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-12" aria-busy="true">
      <span className="sr-only" role="status">
        Cargando el evento
      </span>
      <Skeleton className="h-40 rounded-2xl lg:order-2 lg:h-[30rem]" />
      <div className="flex flex-col gap-6 lg:order-1">
        <Skeleton className="h-7 w-40" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-11 w-full" />
          </div>
        ))}
        <Skeleton className="h-32 w-full" />
      </div>
    </div>
  )
}
