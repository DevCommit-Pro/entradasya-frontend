import type { CheckinResult } from '../../../api/types'
import { Spinner } from '../../../components/ui/Spinner'
import { ScanErrorPanel } from './ScanErrorPanel'
import { ScanVerdict } from './ScanVerdict'

interface ScanResultLayerProps {
  status: 'idle' | 'pending' | 'success' | 'error'
  code: string | undefined
  result: CheckinResult | undefined
  error: unknown
  onClose: () => void
  onRetry: () => void
}

/**
 * Capa del resultado. La región `role="status"` siempre está montada para que
 * los lectores de pantalla anuncien cada cambio: validando, permitido,
 * rechazado o error de conexión.
 */
export function ScanResultLayer({ status, code, result, error, onClose, onRetry }: ScanResultLayerProps) {
  return (
    <div role="status" aria-live="assertive" aria-atomic="true">
      {status === 'pending' && (
        <div className="fixed inset-0 z-50 flex animate-fade flex-col items-center justify-center gap-4 bg-primary-950/90 p-6 text-center text-white">
          <Spinner className="size-10" label="Validando" />
          <p aria-hidden="true" className="text-xl">
            Validando
          </p>
          <p className="font-display text-3xl font-bold tracking-wide tabular-nums">{code}</p>
        </div>
      )}
      {status === 'success' && result && <ScanVerdict result={result} onClose={onClose} />}
      {status === 'error' && <ScanErrorPanel code={code ?? ''} error={error} onRetry={onRetry} onClose={onClose} />}
    </div>
  )
}
