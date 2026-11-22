import type { Role } from '../api/types'

export interface TokenClaims {
  sub: string
  name: string
  email: string
  role: Role
  /** Expiración en segundos desde epoch. */
  exp: number
}

function base64UrlDecode(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

/**
 * Lee los claims de un JWT sin verificar la firma.
 * La verificación es responsabilidad de cada servicio del backend; la web solo
 * necesita saber quién es el usuario y si el token venció.
 */
export function decodeToken(token: string): TokenClaims | null {
  try {
    const [, payload] = token.split('.')
    if (!payload) return null
    return JSON.parse(base64UrlDecode(payload)) as TokenClaims
  } catch {
    return null
  }
}

/** Margen para dar el token por vencido un poco antes (relojes desfasados, peticiones en vuelo). */
export const TOKEN_EXPIRY_SKEW_SECONDS = 30

export function isTokenExpired(claims: TokenClaims, skewSeconds = TOKEN_EXPIRY_SKEW_SECONDS): boolean {
  return claims.exp * 1000 <= Date.now() + skewSeconds * 1000
}
