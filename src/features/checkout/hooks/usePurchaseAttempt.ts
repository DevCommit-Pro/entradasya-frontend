import { useRef, useState } from 'react'
import { isApiError, isSessionChangedError } from '../../../api/http'
import { useCreateOrder } from '../../../api/queries/orders'
import type { ApiError } from '../../../api/http'
import type { CreateOrderInput, Order } from '../../../api/types'
import { createIdempotencyKey } from '../../../lib/uuid'

/**
 * Un intento deliberado de compra (§21.2). Vive solo en memoria mientras la
 * pantalla siga abierta: nunca se guarda en el navegador (lleva la tarjeta).
 */
export interface PurchaseAttempt {
  /** `Idempotency-Key`: la misma en todos los reintentos de este intento. */
  key: string
  /** Payload congelado al confirmar; cada reintento lo repite tal cual. */
  input: CreateOrderInput
  /** Datos para mostrar el intento sin depender del formulario ni del cupo actual. */
  sectorName: string
  unitPrice: number
  total: number
}

/** El POST salió pero no sabemos si se registró la compra. */
export interface Uncertainty {
  /** Error de red, tiempo agotado o 5xx que dejó el resultado en duda. */
  cause: unknown
  /** Error de un reintento posterior (por ejemplo, un 404): no prueba que la compra no exista. */
  lastError: unknown
}

export type AttemptPhase =
  /** Formulario editable. `error`: rechazo previo a crear la orden (400/401/403/404), o null. */
  | { kind: 'editing'; error: unknown }
  /** POST en curso. Si venía de una incertidumbre, la conserva para mostrarla mientras tanto. */
  | { kind: 'sending'; attempt: PurchaseAttempt; uncertainty: Uncertainty | null }
  /** Resultado desconocido: solo se puede reintentar con la misma clave o empezar otra compra a propósito. */
  | { kind: 'uncertain'; attempt: PurchaseAttempt; uncertainty: Uncertainty }
  /** 409 `idempotency_conflict`: la clave ya se usó con otros datos. */
  | { kind: 'conflict'; attempt: PurchaseAttempt; error: ApiError }

export type PurchaseDraft = Omit<PurchaseAttempt, 'key'>

/** Error de red, tiempo agotado o 5xx: la orden pudo haberse creado o no. */
function leavesOutcomeUnknown(error: unknown): boolean {
  if (!isApiError(error)) return true
  return error.status === 0 || error.status >= 500
}

function isIdempotencyConflict(error: unknown): error is ApiError {
  return isApiError(error) && error.status === 409 && error.code === 'idempotency_conflict'
}

function phaseAfterFailure(attempt: PurchaseAttempt, error: unknown, before: Uncertainty | null): AttemptPhase {
  // Otra sesión: no se muestra nada nuevo.
  if (isSessionChangedError(error)) {
    return before ? { kind: 'uncertain', attempt, uncertainty: before } : { kind: 'editing', error: null }
  }
  if (isIdempotencyConflict(error)) return { kind: 'conflict', attempt, error }
  if (leavesOutcomeUnknown(error)) return { kind: 'uncertain', attempt, uncertainty: { cause: error, lastError: null } }
  // 400/401/403/404 antes de crear la orden. Si ya había duda, se conserva:
  // este error no prueba que el envío anterior no haya creado la compra.
  if (before) return { kind: 'uncertain', attempt, uncertainty: { cause: before.cause, lastError: error } }
  return { kind: 'editing', error }
}

/**
 * Ciclo de un intento de compra con `Idempotency-Key` (§21.2):
 * - `submit` genera UNA clave y congela el payload; ignora un segundo envío
 *   mientras el primero está en curso (doble clic, Enter repetido).
 * - Un error de red o timeout no es un rechazo: `retry` repite el mismo payload
 *   con la misma clave, y el servidor devuelve la misma orden sin cobrar dos veces.
 * - Con un intento incierto o en conflicto, el formulario queda bloqueado; solo
 *   `startOver` (acción explícita del usuario) permite otra compra con otra clave.
 * - Ante 200/201/202 llama a `onOrder`; la pantalla de resultado sondea la orden.
 */
export function usePurchaseAttempt(onOrder: (order: Order) => void) {
  const createOrder = useCreateOrder()
  const [phase, setPhase] = useState<AttemptPhase>({ kind: 'editing', error: null })
  // Bloqueo síncrono: el estado de React tarda un render en reflejar el envío.
  const inFlight = useRef(false)

  async function send(attempt: PurchaseAttempt, before: Uncertainty | null) {
    if (inFlight.current) return
    inFlight.current = true
    setPhase({ kind: 'sending', attempt, uncertainty: before })
    try {
      const { order } = await createOrder.mutateAsync({ input: attempt.input, idempotencyKey: attempt.key })
      // `inFlight` sigue en true: la pantalla se va al resultado.
      onOrder(order)
    } catch (error) {
      inFlight.current = false
      setPhase(phaseAfterFailure(attempt, error, before))
    }
  }

  /** Confirma un intento nuevo. Devuelve false si ya hay uno en curso o pendiente. */
  function submit(draft: PurchaseDraft): boolean {
    if (inFlight.current || phase.kind !== 'editing') return false
    void send({ ...draft, key: createIdempotencyKey() }, null)
    return true
  }

  /** Repite exactamente el intento incierto: mismo payload, misma clave. */
  function retry() {
    if (phase.kind !== 'uncertain') return
    void send(phase.attempt, phase.uncertainty)
  }

  /** Descarta el intento a pedido del usuario; el próximo envío usará otra clave. */
  function startOver() {
    if (inFlight.current || (phase.kind !== 'uncertain' && phase.kind !== 'conflict')) return
    setPhase({ kind: 'editing', error: null })
  }

  return { phase, submit, retry, startOver }
}
