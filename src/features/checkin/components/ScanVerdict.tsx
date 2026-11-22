import { useEffect } from 'react'
import type { CheckinResult } from '../../../api/types'
import { cn } from '../../../lib/cn'
import { formatTime } from '../../../lib/format'
import { checkinReasonLabel } from '../../../lib/labels'
import { entryMoment } from '../scan-code'
import { AutoCloseButton } from './AutoCloseButton'
import { ResultStamp } from './ResultStamp'

interface ScanVerdictProps {
  result: CheckinResult
  onClose: () => void
}

/** Segundos en pantalla. El rechazo queda más tiempo: el portero suele explicarlo. */
const SECONDS = { allowed: 4, rejected: 6 } as const

function rejectionDetail(result: CheckinResult): string {
  switch (result.reason) {
    case 'already_used':
      return result.firstEntryAt
        ? `Primer ingreso: ${entryMoment(result.firstEntryAt)}.`
        : 'Esta entrada ya se registró antes.'
    case 'wrong_event':
      return result.ticketEventName ? `Es para «${result.ticketEventName}».` : 'Es para otro evento.'
    default:
      return 'El código no existe. Revisa que esté bien escrito o pide la entrada original.'
  }
}

/**
 * Resultado de validar una entrada, a pantalla completa y legible a un metro:
 * el fondo entero toma el color del estado y el sello cae sobre la entrada.
 * Verde: texto oscuro (gray-950 sobre success, 5.3:1). Rojo: texto blanco (4.8:1).
 */
export function ScanVerdict({ result, onClose }: ScanVerdictProps) {
  const allowed = result.result === 'allowed'

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== 'Escape') return
      e.preventDefault()
      onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const notch = allowed ? 'bg-success' : 'bg-danger'

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex animate-fade flex-col overflow-y-auto p-4 sm:p-8',
        allowed ? 'bg-success text-gray-950' : 'bg-danger text-white',
      )}
    >
      <div className="m-auto w-full max-w-md">
        <article className="rounded-2xl bg-white text-gray-950 shadow-2xl shadow-black/25">
          <div className="px-5 pt-6 pb-5 sm:px-7 sm:pt-8">
            <ResultStamp allowed={allowed} />
            {allowed ? (
              <>
                <p className="mt-5 font-display text-3xl font-extrabold break-words sm:text-4xl">{result.holderName}</p>
                <p className="mt-1 text-xl">
                  Sector <strong className="font-semibold">{result.sectorName}</strong>
                </p>
              </>
            ) : (
              <>
                <p className="mt-5 font-display text-3xl font-extrabold sm:text-4xl">
                  {result.reason ? checkinReasonLabel[result.reason] : 'Entrada no válida'}
                </p>
                <p className="mt-1 text-lg text-gray-700">{rejectionDetail(result)}</p>
              </>
            )}
          </div>

          {/* Troquel: separa el cuerpo de la entrada de su talón. */}
          <div aria-hidden="true" className="relative h-5">
            <span className={cn('absolute top-0 -left-2.5 size-5 rounded-full', notch)} />
            <span className="absolute inset-x-5 top-1/2 -translate-y-1/2 perforation" />
            <span className={cn('absolute top-0 -right-2.5 size-5 rounded-full', notch)} />
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 px-5 pt-3 pb-5 text-sm sm:px-7 sm:pb-6">
            <div className="col-span-2">
              <dt className="text-gray-600">Código</dt>
              <dd className="font-display text-xl font-bold tracking-wide tabular-nums">{result.code}</dd>
            </div>
            {!allowed && result.holderName && (
              <div>
                <dt className="text-gray-600">Titular</dt>
                <dd className="font-semibold">{result.holderName}</dd>
              </div>
            )}
            {!allowed && result.sectorName && (
              <div>
                <dt className="text-gray-600">Sector</dt>
                <dd className="font-semibold">{result.sectorName}</dd>
              </div>
            )}
            <div>
              <dt className="text-gray-600">Validada</dt>
              <dd className="font-semibold tabular-nums">{formatTime(result.checkedAt)}</dd>
            </div>
          </dl>
        </article>

        <AutoCloseButton
          key={result.checkedAt}
          seconds={allowed ? SECONDS.allowed : SECONDS.rejected}
          onClose={onClose}
          tone={allowed ? 'dark' : 'light'}
          className="mt-6"
        >
          Escanear siguiente
        </AutoCloseButton>
      </div>
    </div>
  )
}
