import type { Role, User } from '../api/types'
import { decodeToken, isTokenExpired } from '../lib/jwt'
import { db, type MockUser } from './db'

/**
 * JWT simulado: mismo formato (header.payload.firma) y claims que emitirá auth
 * (sub, name, email, role, iat y exp de 8 horas), pero con una firma falsa.
 * Solo para los mocks: la web nunca verifica la firma.
 */
function base64Url(value: string): string {
  const bytes = new TextEncoder().encode(value)
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('')
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const EIGHT_HOURS = 8 * 3600

export function createToken(user: MockUser): string {
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const iat = Math.floor(Date.now() / 1000)
  const payload = base64Url(
    JSON.stringify({
      sub: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      iat,
      exp: iat + EIGHT_HOURS,
    }),
  )
  return `${header}.${payload}.mock`
}

export function toPublicUser(user: MockUser): User {
  return { id: user.id, name: user.name, email: user.email, role: user.role }
}

/** Usuario del header Authorization, o null si falta o venció. */
export function userFromRequest(request: Request): MockUser | null {
  const header = request.headers.get('Authorization')
  if (!header?.startsWith('Bearer ')) return null
  const claims = decodeToken(header.slice(7))
  if (!claims || !claims.sub || isTokenExpired(claims, 0)) return null
  const user = db.state.users.find((u) => u.id === claims.sub)
  // El rol del token debe coincidir con el del usuario (rechaza roles desconocidos o alterados).
  return user && user.role === claims.role ? user : null
}

export function hasRole(user: MockUser | null, ...roles: Role[]): user is MockUser {
  return user !== null && roles.includes(user.role)
}
