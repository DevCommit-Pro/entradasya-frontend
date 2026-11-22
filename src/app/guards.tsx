import { Navigate, Outlet, useLocation } from 'react-router'
import type { Role } from '../api/types'
import { useSession } from '../session/useSession'

interface RequireRoleProps {
  roles: Role[]
}

/**
 * Protege un grupo de rutas: sin sesión lleva a /ingresar (y vuelve después),
 * con otro rol lleva a /sin-acceso.
 */
export function RequireRole({ roles }: RequireRoleProps) {
  const { user } = useSession()
  const location = useLocation()

  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/ingresar?next=${next}`} replace />
  }
  if (!roles.includes(user.role)) {
    return <Navigate to="/sin-acceso" replace />
  }
  return <Outlet />
}
