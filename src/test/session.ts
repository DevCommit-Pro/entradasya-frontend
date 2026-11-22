import type { Role } from '../api/types'
import { db, type MockUser } from '../mocks/db'
import { createToken, toPublicUser } from '../mocks/token'
import { startSession } from '../session/session-store'

/** Usuario semilla de un rol (o uno concreto por id). */
export function seedUser(role: Role, id?: string): MockUser {
  const user = db.state.users.find((u) => (id ? u.id === id : u.role === role))
  if (!user || user.role !== role) throw new Error(`No hay un usuario semilla ${id ?? ''} con el rol ${role}`)
  return user
}

/**
 * Inicia sesión directamente en el store en memoria, con el mismo JWT simulado
 * que emite `POST /auth/login`. Devuelve el usuario y su token.
 */
export function loginAs(role: Role, id?: string): { user: MockUser; token: string } {
  const user = seedUser(role, id)
  const token = createToken(user)
  if (!startSession({ token, user: toPublicUser(user) })) throw new Error('El token simulado no es válido')
  return { user, token }
}
