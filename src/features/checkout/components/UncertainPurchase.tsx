import { useEffect, useRef } from 'react'
import { errorMessage, isApiError, isSessionChangedError } from '../../../api/http'
import { Button } from '../../../components/ui/Button'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import type { PurchaseAttempt } from '../hooks/usePurchaseAttempt'
import { FrozenAttempt } from './FrozenAttempt'
import { StartOverButton } from './StartOverButton'

interface UncertainPurchaseProps {
  attempt: PurchaseAttempt
  /** Error de red, tiempo agotado o 5xx que dejó el resultado en duda. */
  cause: unknown
  /** Error de un reintento posterior, si lo hubo. */
  lastError: unknown
  /** El reintento está en curso. */
  retrying: boolean
  onRetry: () => void
  onStartOver: () => void
}

function causeText(cause: unknown): string {
  if (isApiError(cause) && cause.code === 'timeout') return 'El servidor tardó demasiado en responder.'
  if (isApiError(cause) && cause.status === 0) return 'Se cortó la conexión antes de recibir la respuesta.'
  return 'El servidor falló antes de confirmar la compra.'
}

/**
 * El POST salió pero no llegó la respuesta (§21.2.4): no es un rechazo. El
 * reintento repite el mismo intento con la misma clave, así que el servidor
 * devuelve la misma orden en lugar de cobrar otra vez.
 */
export function UncertainPurchase({ attempt, cause, lastError, retrying, onRetry, onStartOver }: UncertainPurchaseProps) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    ref.current?.focus()
  }, [])

  const showLastError = lastError !== null && !isSessionChangedError(lastError)

  return (
    <section
      ref={ref}
      tabIndex={-1}
      role="alert"
      aria-labelledby="uncertain-title"
      className="flex animate-pop flex-col gap-5 rounded-2xl border-2 border-warning bg-warning-soft p-6 text-gray-900 sm:p-8"
    >
      <div className="flex flex-col gap-2">
        <h2 id="uncertain-title" className="text-2xl text-gray-950">
          No sabemos si la compra se registró
        </h2>
        <p className="max-w-[56ch]">
          {causeText(cause)} Reintenta para consultarla: no se te cobrará dos veces, porque enviamos exactamente la misma
          compra.
        </p>
      </div>

      <FrozenAttempt attempt={attempt} />

      {showLastError && !retrying && (
        <p className="rounded-lg bg-white px-4 py-3 text-sm">
          <span className="font-semibold">El último reintento no pudo consultarla:</span> {errorMessage(lastError)} Esto no
          prueba que la compra anterior no exista; revisa Mis compras antes de comprar otra vez.
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button size="lg" onClick={onRetry} loading={retrying}>
          {retrying ? 'Consultando la compra' : 'Reintentar'}
        </Button>
        <ButtonLink to="/mis-compras" viewTransition variant="secondary" size="lg">
          Revisar Mis compras
        </ButtonLink>
        {!retrying && <StartOverButton onConfirm={onStartOver} />}
      </div>
    </section>
  )
}
