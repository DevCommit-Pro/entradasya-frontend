import { Link, Outlet, useNavigate } from 'react-router'
import { Logo } from '../../components/brand/Logo'
import { useSession } from '../../session/useSession'

/**
 * Layout de la portería: fondo oscuro, sin distracciones, pensado para usarse
 * de pie con el celular en la mano.
 */
export function DoorLayout() {
  const { user, signOut } = useSession()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-dvh flex-col bg-primary-950 text-white">
      <header className="flex h-14 items-center gap-3 border-b border-white/10 px-4">
        <Link to="/porteria" viewTransition aria-label="Portería, elegir evento" className="shrink-0">
          <Logo variant="inverse" className="h-7 w-auto" title="" />
        </Link>
        <span className="text-sm text-primary-200">Portería</span>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden text-sm text-primary-100 sm:inline">{user?.name}</span>
          <button
            type="button"
            onClick={() => {
              signOut()
              navigate('/ingresar', { viewTransition: true })
            }}
            className="rounded-full px-3 py-1.5 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-accent"
          >
            Salir
          </button>
        </div>
      </header>
      <main id="contenido" className="flex flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  )
}
