import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import type { AuthResponse, Role } from '../api/types'
import { SessionContext, type SessionValue } from './session-context'
import { endSession, getSessionSnapshot, onSessionChange, startSession, subscribeSession } from './session-store'

interface SessionProviderProps {
  children: ReactNode
}

function signIn(auth: AuthResponse): void {
  startSession(auth)
}

function signOut(): void {
  endSession('signed_out')
}

/**
 * Expone la sesión en memoria a React. En cada ingreso o salida cancela las
 * consultas en curso y vacía la caché, así ningún dato privado pasa de una
 * sesión a otra y los sondeos se detienen.
 */
export function SessionProvider({ children }: SessionProviderProps) {
  const queryClient = useQueryClient()
  const session = useSyncExternalStore(subscribeSession, getSessionSnapshot)

  useEffect(
    () =>
      onSessionChange(() => {
        void queryClient.cancelQueries()
        queryClient.clear()
      }),
    [queryClient],
  )

  const value = useMemo<SessionValue>(() => {
    const { user, endReason } = session
    return {
      user,
      isAuthenticated: user !== null,
      hasRole: (...roles: Role[]) => user !== null && roles.includes(user.role),
      endReason,
      signIn,
      signOut,
    }
  }, [session])

  return <SessionContext value={value}>{children}</SessionContext>
}
