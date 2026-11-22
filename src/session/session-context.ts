import { createContext } from 'react'
import type { AuthResponse, Role, User } from '../api/types'
import type { SessionEndReason } from './session-store'

export interface SessionValue {
  user: User | null
  isAuthenticated: boolean
  hasRole: (...roles: Role[]) => boolean
  /** Por qué terminó la sesión anterior (vencida, 401 o salida voluntaria); null si hay sesión. */
  endReason: SessionEndReason | null
  signIn: (auth: AuthResponse) => void
  /** Borra token y usuario, cancela y vacía la caché y detiene los sondeos. */
  signOut: () => void
}

export const SessionContext = createContext<SessionValue | null>(null)
