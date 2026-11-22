import { useContext } from 'react'
import { SessionContext, type SessionValue } from './session-context'

/** Usuario con sesión, rol y acciones de ingreso/salida. */
export function useSession(): SessionValue {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useSession debe usarse dentro de <SessionProvider>')
  return value
}
