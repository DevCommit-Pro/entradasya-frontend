import { useEffect, useRef } from 'react'
import type { ApiError } from '../../../api/http'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import type { PurchaseAttempt } from '../hooks/usePurchaseAttempt'
import { FrozenAttempt } from './FrozenAttempt'
import { StartOverButton } from './StartOverButton'

interface PurchaseConflictProps {
  attempt: PurchaseAttempt
  /** 409 `idempotency_conflict`, con el mensaje del servidor. */
  error: ApiError
  onStartOver: () => void
}

/**
 * La clave de este intento ya se usó con otros datos (§21.2.5). No se genera
 * otra en silencio: el usuario revisa su historial o empieza una compra nueva.
 */
export function PurchaseConflict({ attempt, error, onStartOver }: PurchaseConflictProps) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    ref.current?.focus()
  }, [])

  return (
    <section
      ref={ref}
      tabIndex={-1}
      role="alert"
      aria-labelledby="conflict-title"
      className="flex animate-pop flex-col gap-5 rounded-2xl border-2 border-warning bg-warning-soft p-6 text-gray-900 sm:p-8"
    >
      <div className="flex flex-col gap-2">
        <h2 id="conflict-title" className="text-2xl text-gray-950">
          Esta compra no coincide con el envío anterior
        </h2>
        <p className="max-w-[56ch]">{error.message}</p>
      </div>

      <FrozenAttempt attempt={attempt} />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <ButtonLink to="/mis-compras" viewTransition size="lg">
          Revisar Mis compras
        </ButtonLink>
        <StartOverButton onConfirm={onStartOver} />
      </div>
    </section>
  )
}
