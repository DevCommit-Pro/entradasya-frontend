import { Spinner } from '../../components/ui/Spinner'

/** Mientras carga el código de una ruta. */
export function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-primary-500">
      <Spinner className="size-8" label="Cargando la página" />
    </div>
  )
}
