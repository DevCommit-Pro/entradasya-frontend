import { errorMessage, isApiError } from '../../../api/http'
import { Button } from '../../../components/ui/Button'
import { Dialog } from '../../../components/ui/Dialog'
import { formatNumber } from '../../../lib/format'

interface CancelEventDialogProps {
  open: boolean
  eventName: string
  /** Cupos ocupados (vendidos + reservados) según los datos del evento. */
  occupied: number
  loading: boolean
  error: unknown
  onClose: () => void
  onConfirm: () => void
}

/**
 * Confirma la cancelación: el evento deja de venderse y no se puede volver a publicar.
 * Con ventas o reservas no se puede cancelar en esta etapa (`409 event_has_commitments`, §20.4):
 * se avisa antes de confirmar y, si el servidor lo rechaza, se muestra su mensaje.
 */
export function CancelEventDialog({ open, eventName, occupied, loading, error, onClose, onConfirm }: CancelEventDialogProps) {
  const rejected = isApiError(error) && error.code === 'event_has_commitments'
  const blocked = occupied > 0 || rejected

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={blocked ? 'Este evento no se puede cancelar' : '¿Cancelar este evento?'}
      description={
        blocked
          ? undefined
          : `${eventName} deja de venderse y sale de la cartelera. Un evento cancelado no se puede volver a publicar.`
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Volver
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={loading} disabled={blocked}>
            Cancelar evento
          </Button>
        </>
      }
    >
      {rejected && (
        <p role="alert" className="rounded-xl bg-danger-soft p-4 text-gray-900">
          {errorMessage(error)}
        </p>
      )}
      {blocked && (
        <div className="flex flex-col gap-2 text-fg-muted">
          <p>
            {occupied > 0 ? (
              <>
                {eventName} tiene{' '}
                <span className="font-semibold text-fg tabular-nums">{formatNumber(occupied)}</span>{' '}
                {occupied === 1 ? 'entrada vendida o reservada' : 'entradas vendidas o reservadas'}.
              </>
            ) : (
              <>{eventName} ya tiene compras o reservas.</>
            )}{' '}
            Por ahora, un evento con compras o reservas no se puede cancelar: la anulación con reembolso todavía no está
            disponible.
          </p>
          <p>Puedes seguir editando el nombre, la descripción, el cartel y los sectores.</p>
        </div>
      )}
      {Boolean(error) && !rejected && (
        <p role="alert" className="rounded-xl bg-danger-soft p-4 text-sm text-gray-900">
          {errorMessage(error)}
        </p>
      )}
    </Dialog>
  )
}
