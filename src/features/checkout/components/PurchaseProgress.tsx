import type { Step } from '../../../components/ui/Stepper'
import { Stepper } from '../../../components/ui/Stepper'
import { formatMoney } from '../../../lib/format'

interface PurchaseProgressProps {
  total: number
}

/**
 * Pasos del intento visto desde la web, no del backend: los datos ya se
 * revisaron, la compra se está registrando y el resultado se verá en la
 * siguiente pantalla. Nada aquí afirma que el pago se aprobó o se rechazó.
 */
const STEPS: Step[] = [
  { label: 'Datos de la compra revisados', state: 'done' },
  { label: 'Registrando tu compra', state: 'active' },
  { label: 'Resultado del pago y de tus entradas', state: 'pending' },
]

/** Espera del POST /orders: el resultado real lo muestra /compras/:id. */
export function PurchaseProgress({ total }: PurchaseProgressProps) {
  return (
    <section
      role="status"
      aria-live="polite"
      aria-labelledby="progress-title"
      className="flex animate-pop flex-col gap-6 rounded-2xl border border-line bg-white p-6 sm:p-8"
    >
      <div className="flex flex-col gap-1">
        <h2 id="progress-title" className="text-2xl">
          Pagando {formatMoney(total)}
        </h2>
        <p className="text-fg-muted">No cierres esta página ni vuelvas a pagar: en unos segundos te mostramos el resultado.</p>
      </div>
      <Stepper steps={STEPS} label="Progreso de la compra" />
    </section>
  )
}
