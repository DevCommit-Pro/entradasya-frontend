import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { authApi } from '../api/auth'
import type { Role } from '../api/types'
import { cn } from '../lib/cn'
import { roleLabel } from '../lib/labels'
import { homeForRole } from '../session/home-for-role'
import { useSession } from '../session/useSession'
import { DEFAULT_SETTINGS, db, type MockSettings, type ScenarioKey } from './db'
import { setScenario } from './order-processor'

const DEMO_ACCOUNTS: Record<Role, string> = {
  customer: 'cliente@entradasya.bo',
  organizer: 'organizador@entradasya.bo',
  doorman: 'portero@entradasya.bo',
}

interface Scenario {
  key: ScenarioKey
  label: string
  description: string
}

/** Escenarios de falla deliberados (§20.1). Al apagarlos, las compras afectadas se reconcilian. */
const SCENARIOS: Scenario[] = [
  { key: 'slowProcessing', label: 'Procesamiento lento', description: 'La compra responde 202 y la pantalla consulta su estado.' },
  { key: 'paymentTimeout', label: 'Pago sin respuesta', description: 'Queda “verificando pago”, sin liberar cupos.' },
  { key: 'ticketIssuanceFails', label: 'Emisión fallida', description: 'Pago aprobado, entradas pendientes de recuperar.' },
  { key: 'releaseFails', label: 'Liberación fallida', description: 'Con tarjeta …0000, el rechazo queda con cupos por liberar.' },
  { key: 'mailDown', label: 'Correo caído', description: 'La compra se completa sin enviar el correo.' },
]

/**
 * Barra flotante solo visible con mocks: cambiar de rol con un clic, activar
 * escenarios de falla y restablecer los datos de prueba.
 */
export function DevToolbar() {
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState<MockSettings>(() => ({ ...db.state.settings }))
  const [busy, setBusy] = useState<Role | null>(null)
  const { signIn, user } = useSession()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  async function loginAs(role: Role) {
    setBusy(role)
    try {
      const auth = await authApi.login({ email: DEMO_ACCOUNTS[role], password: 'entradas123' })
      signIn(auth)
      void navigate(homeForRole(role), { viewTransition: true })
      setOpen(false)
    } finally {
      setBusy(null)
    }
  }

  function toggle(key: ScenarioKey, enabled: boolean) {
    setScenario(key, enabled)
    setSettings({ ...db.state.settings })
    if (!enabled) void queryClient.invalidateQueries()
  }

  return (
    <div className="fixed bottom-3 left-3 z-40 print:hidden sm:bottom-4 sm:left-4">
      {open && (
        <div className="mb-2 max-h-[calc(100dvh-5rem)] w-80 max-w-[calc(100vw-1.5rem)] animate-pop overflow-y-auto rounded-2xl border border-line bg-white p-4 text-fg shadow-2xl">
          <p className="font-display text-lg font-extrabold">Datos de prueba</p>
          <p className="mt-0.5 text-xs text-fg-muted">API simulada en el navegador. Contraseña de todas las cuentas: entradas123</p>

          <p className="mt-3 text-sm font-semibold">Entrar como</p>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {(Object.keys(DEMO_ACCOUNTS) as Role[]).map((role) => (
              <button
                key={role}
                type="button"
                disabled={busy !== null}
                onClick={() => void loginAs(role)}
                aria-pressed={user?.role === role}
                className={cn(
                  'rounded-lg border px-2 py-1.5 text-sm font-semibold transition-colors',
                  user?.role === role ? 'border-primary bg-primary-pastel-100 text-primary-800' : 'border-line hover:bg-gray-50',
                )}
              >
                {busy === role ? '…' : roleLabel[role]}
              </button>
            ))}
          </div>

          <fieldset className="mt-3">
            <legend className="text-sm font-semibold">Escenarios de falla</legend>
            <ul className="mt-1 divide-y divide-line">
              {SCENARIOS.map(({ key, label, description }) => (
                <li key={key}>
                  <label className="flex cursor-pointer items-center justify-between gap-3 py-1.5">
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{label}</span>
                      <span className="block text-xs text-fg-muted">{description}</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={settings[key]}
                      onChange={(e) => toggle(key, e.target.checked)}
                      className="size-5 shrink-0 accent-primary"
                    />
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>

          <button
            type="button"
            onClick={() => {
              db.reset()
              setSettings({ ...DEFAULT_SETTINGS })
              void queryClient.invalidateQueries()
            }}
            className="mt-3 w-full rounded-lg bg-gray-100 px-3 py-2 text-sm font-semibold hover:bg-gray-200"
          >
            Restablecer datos de prueba
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full bg-gray-900 p-3 text-sm font-semibold text-white opacity-80 shadow-lg hover:bg-gray-800 hover:opacity-100 sm:px-3.5 sm:py-2 sm:opacity-100"
      >
        <span aria-hidden="true" className="size-2 rounded-full bg-complement-400" />
        <span className="sr-only sm:not-sr-only">Datos de prueba</span>
      </button>
    </div>
  )
}
