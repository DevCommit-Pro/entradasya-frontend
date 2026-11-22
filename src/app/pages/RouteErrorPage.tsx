import { isRouteErrorResponse, useRouteError } from 'react-router'
import { Button } from '../../components/ui/Button'
import { NotFoundPage } from './NotFoundPage'

/** Error inesperado al renderizar una ruta. */
export function RouteErrorPage() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />

  return (
    <section role="alert" className="mx-auto flex max-w-xl flex-col items-start gap-5 px-4 py-24 sm:px-6">
      <h1 className="text-4xl">La página no se pudo mostrar</h1>
      <p className="text-lg text-fg-muted">
        Ocurrió un error inesperado. Recarga la página; si vuelve a pasar, intenta de nuevo en unos minutos.
      </p>
      <Button onClick={() => window.location.reload()}>Recargar la página</Button>
    </section>
  )
}
