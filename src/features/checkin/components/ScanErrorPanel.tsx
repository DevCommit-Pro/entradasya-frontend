import { useEffect } from 'react'
import { errorMessage } from '../../../api/http'
import { Button } from '../../../components/ui/Button'
import { DoorIcon } from './DoorIcon'

interface ScanErrorPanelProps {
  code: string
  error: unknown
  onRetry: () => void
  onClose: () => void
}

/**
 * La validación no llegó al servidor (red, tiempo de espera o error interno).
 * No es un rechazo: se muestra sobre el fondo de la portería, sin sello ni rojo,
 * y no se cierra solo para que el portero vuelva a registrar la entrada.
 */
export function ScanErrorPanel({ code, error, onRetry, onClose }: ScanErrorPanelProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex animate-fade flex-col overflow-y-auto bg-primary-950/95 p-4 text-white sm:p-8">
      <div className="m-auto w-full max-w-md animate-pop rounded-2xl border-2 border-warning bg-primary-900 p-6 sm:p-8">
        <DoorIcon name="no-signal" className="size-10 text-warning" />
        <h2 className="mt-4 text-3xl">No se pudo validar la entrada</h2>
        <p className="mt-2 text-lg text-primary-100">{errorMessage(error)}</p>
        <p className="mt-4 text-sm text-primary-200">Código</p>
        <p className="font-display text-2xl font-bold tracking-wide tabular-nums">{code}</p>
        <p className="mt-4 text-primary-100">
          Vuelve a registrarla antes de dejar pasar a la persona. Si aparece «Entrada ya utilizada» con la hora de hace
          un momento, el primer intento sí llegó.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <Button autoFocus size="lg" onClick={onRetry} className="w-full focus-visible:outline-accent">
            Registrar de nuevo
          </Button>
          <button
            type="button"
            onClick={onClose}
            className="h-12 rounded-full font-semibold text-white hover:bg-white/10 focus-visible:outline-accent"
          >
            Volver al escáner
          </button>
        </div>
      </div>
    </div>
  )
}
