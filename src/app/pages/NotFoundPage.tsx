import { ButtonLink } from '../../components/ui/ButtonLink'

export function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-start gap-5 px-4 py-24 sm:px-6">
      <p className="font-display text-6xl font-extrabold text-primary-200">404</p>
      <h1 className="text-4xl">Esta página no existe</h1>
      <p className="text-lg text-fg-muted">
        Puede que el enlace esté mal escrito o que el evento ya no esté publicado. En la cartelera están todos los eventos
        a la venta.
      </p>
      <ButtonLink to="/" viewTransition>
        Ver la cartelera
      </ButtonLink>
    </section>
  )
}
