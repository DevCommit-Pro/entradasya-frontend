import { formatMoney } from '../../../lib/format'
import type { PurchaseAttempt } from '../hooks/usePurchaseAttempt'

interface FrozenAttemptProps {
  attempt: PurchaseAttempt
}

/** Los datos del intento, tal como se enviaron. No se pueden cambiar mientras su resultado esté en duda. */
export function FrozenAttempt({ attempt }: FrozenAttemptProps) {
  const { quantity, card } = attempt.input
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-lg border border-line bg-white px-4 py-3 text-sm">
      <dt className="text-fg-muted">Entradas</dt>
      <dd className="font-medium text-fg">
        {attempt.sectorName} × {quantity}
      </dd>
      <dt className="text-fg-muted">Total</dt>
      <dd className="font-medium text-fg tabular-nums">{formatMoney(attempt.total)}</dd>
      <dt className="text-fg-muted">Tarjeta</dt>
      <dd className="font-medium text-fg tabular-nums">•••• {card.number.slice(-4)}</dd>
    </dl>
  )
}
