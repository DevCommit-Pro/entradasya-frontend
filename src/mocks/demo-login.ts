import type { Role } from '../api/types'
import { startSession } from '../session/session-store'
import { db } from './db'
import { createToken, toPublicUser } from './token'

const ROLES: Role[] = ['customer', 'organizer', 'doorman']

/**
 * Solo con mocks: `?demo=customer|organizer|doorman` en cualquier URL inicia sesión
 * con la cuenta de prueba de ese rol (útil para demos y capturas automáticas).
 * La sesión queda en memoria antes del primer render.
 */
export function applyDemoLogin(): void {
  const url = new URL(window.location.href)
  const role = url.searchParams.get('demo') as Role | null
  if (!role || !ROLES.includes(role)) return

  const user = db.state.users.find((u) => u.role === role)
  if (user) startSession({ token: createToken(user), user: toPublicUser(user) })

  url.searchParams.delete('demo')
  window.history.replaceState(null, '', url.pathname + url.search + url.hash)
}
