import { ButtonLink } from '../../../components/ui/ButtonLink'

/** El evento no existe o no pertenece a la cuenta del organizador. */
export function EventNotFound() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-start gap-5 px-4 py-24 sm:px-6">
      <h1 className="text-4xl">No encontramos este evento</h1>
      <p className="text-lg text-fg-muted">
        Puede que el enlace esté mal escrito o que el evento sea de otra cuenta. En Mis eventos están todos los que
        organizas.
      </p>
      <ButtonLink to="/organizador" viewTransition variant="brand">
        Ir a Mis eventos
      </ButtonLink>
    </section>
  )
}
