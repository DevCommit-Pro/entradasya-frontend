import { ButtonLink } from '../../components/ui/ButtonLink'
import { roleLabel } from '../../lib/labels'
import { homeForRole } from '../../session/home-for-role'
import { useSession } from '../../session/useSession'

export function ForbiddenPage() {
  const { user } = useSession()
  return (
    <section className="mx-auto flex max-w-xl flex-col items-start gap-5 px-4 py-24 sm:px-6">
      <h1 className="text-4xl">Esta sección es para otro tipo de cuenta</h1>
      <p className="text-lg text-fg-muted">
        {user
          ? `Ingresaste como ${roleLabel[user.role].toLowerCase()}. Para entrar aquí, sal de tu cuenta e ingresa con una cuenta que tenga el permiso.`
          : 'Ingresa con una cuenta que tenga permiso para ver esta sección.'}
      </p>
      <ButtonLink to={user ? homeForRole(user.role) : '/ingresar'} viewTransition>
        {user ? 'Ir a mi inicio' : 'Ingresar'}
      </ButtonLink>
    </section>
  )
}
