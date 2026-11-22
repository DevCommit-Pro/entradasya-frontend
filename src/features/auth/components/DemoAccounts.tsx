import type { Role } from '../../../api/types'
import { roleLabel } from '../../../lib/labels'

/** Cuentas de los datos de prueba (solo se muestran con la API simulada). */
const ACCOUNTS: Array<{ role: Role; email: string }> = [
  { role: 'customer', email: 'cliente@entradasya.bo' },
  { role: 'organizer', email: 'organizador@entradasya.bo' },
  { role: 'doorman', email: 'portero@entradasya.bo' },
]

export const DEMO_PASSWORD = 'entradas123'

interface DemoAccountsProps {
  onPick: (email: string, password: string) => void
}

/** Atajo para probar la app con los datos simulados: completa el formulario con una cuenta. */
export function DemoAccounts({ onPick }: DemoAccountsProps) {
  return (
    <section aria-labelledby="demo-accounts" className="flex flex-col gap-3 rounded-2xl border border-dashed border-gray-300 p-4">
      <div className="flex flex-col gap-0.5">
        <h2 id="demo-accounts" className="font-sans text-base font-semibold tracking-normal">
          Cuentas de prueba
        </h2>
        <p className="text-sm text-fg-muted">
          Contraseña de todas: <span className="font-semibold text-fg">{DEMO_PASSWORD}</span>
        </p>
      </div>
      <ul className="flex flex-col divide-y divide-line">
        {ACCOUNTS.map((account) => (
          <li key={account.role} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
            <div className="flex min-w-0 flex-col">
              <span className="text-sm font-semibold text-fg">{roleLabel[account.role]}</span>
              <span className="truncate text-sm text-fg-muted">{account.email}</span>
            </div>
            <button
              type="button"
              onClick={() => onPick(account.email, DEMO_PASSWORD)}
              aria-label={`Completar con la cuenta de ${roleLabel[account.role].toLowerCase()}`}
              className="h-9 shrink-0 rounded-full px-4 text-sm font-semibold text-primary-700 hover:bg-primary-50"
            >
              Completar
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
