import type { AuthResponse, User } from '../api/types'
import { TOKEN_EXPIRY_SKEW_SECONDS, decodeToken, isTokenExpired } from '../lib/jwt'

/**
 * Sesión solo en memoria (contrato v1.2, §21.1): sin localStorage ni sessionStorage.
 * Recargar la página pide ingresar de nuevo.
 *
 * - `api/http.ts` lee el token y la época para el header Authorization y para
 *   descartar respuestas de una sesión anterior.
 * - `SessionProvider` se suscribe con `useSyncExternalStore` y limpia la caché de
 *   React Query cada vez que la sesión cambia.
 * - `mocks/demo-login.ts` inicia la sesión antes del primer render.
 */

/** Por qué terminó la última sesión. Sirve para explicarlo en la pantalla de ingreso. */
export type SessionEndReason = 'signed_out' | 'expired' | 'unauthorized'

export interface SessionSnapshot {
  token: string | null
  user: User | null
  /**
   * Aumenta en cada ingreso y cada salida. Una respuesta que llega con otra
   * época pertenece a una sesión anterior y se descarta.
   */
  epoch: number
  endReason: SessionEndReason | null
}

type Listener = () => void

let snapshot: SessionSnapshot = { token: null, user: null, epoch: 0, endReason: null }
const listeners = new Set<Listener>()
const changeHooks = new Set<Listener>()
let expiryTimer: ReturnType<typeof setTimeout> | undefined

/** setTimeout acepta como máximo ~24,8 días. */
const MAX_TIMEOUT_MS = 2_147_483_647

function emit(next: SessionSnapshot): void {
  snapshot = next
  // Primero los efectos (cancelar y limpiar la caché), después el render.
  changeHooks.forEach((hook) => hook())
  listeners.forEach((listener) => listener())
}

function scheduleExpiry(exp: number): void {
  clearTimeout(expiryTimer)
  const ms = (exp - TOKEN_EXPIRY_SKEW_SECONDS) * 1000 - Date.now()
  expiryTimer = setTimeout(
    () => {
      if (snapshot.token && isExpired(snapshot.token)) endSession('expired')
      else if (snapshot.token) scheduleExpiry(exp)
    },
    Math.min(Math.max(ms, 0), MAX_TIMEOUT_MS),
  )
}

function isExpired(token: string): boolean {
  const claims = decodeToken(token)
  return !claims || isTokenExpired(claims)
}

export function getSessionSnapshot(): SessionSnapshot {
  return snapshot
}

export function subscribeSession(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * Registra un efecto que corre en cada ingreso o salida, antes de avisar a React.
 * `SessionProvider` lo usa para cancelar y vaciar la caché de React Query.
 */
export function onSessionChange(hook: Listener): () => void {
  changeHooks.add(hook)
  return () => changeHooks.delete(hook)
}

/** Época actual de la sesión. */
export function getSessionEpoch(): number {
  return snapshot.epoch
}

/** Token vigente, o null. Si venció, cierra la sesión en el acto. */
export function getToken(): string | null {
  const { token } = snapshot
  if (!token) return null
  if (isExpired(token)) {
    endSession('expired')
    return null
  }
  return token
}

/** Guarda la sesión recibida de login o registro. Devuelve false si el token no sirve. */
export function startSession(auth: AuthResponse): boolean {
  const claims = decodeToken(auth.token)
  if (!claims || isTokenExpired(claims)) return false
  emit({ token: auth.token, user: auth.user, epoch: snapshot.epoch + 1, endReason: null })
  scheduleExpiry(claims.exp)
  return true
}

/** Borra token y usuario. Las respuestas pendientes de esta sesión se descartan. */
export function endSession(reason: SessionEndReason = 'signed_out'): void {
  clearTimeout(expiryTimer)
  if (!snapshot.token && !snapshot.user) return
  emit({ token: null, user: null, epoch: snapshot.epoch + 1, endReason: reason })
}
