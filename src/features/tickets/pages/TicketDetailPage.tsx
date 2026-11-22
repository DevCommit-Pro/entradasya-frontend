import { Link, useParams } from 'react-router'
import { errorMessage, isApiError } from '../../../api/http'
import { useDownloadTicketPdf, useTicket } from '../../../api/queries/tickets'
import { BackLink } from '../../../components/ui/BackLink'
import { Button } from '../../../components/ui/Button'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { Skeleton } from '../../../components/ui/Skeleton'
import { useToast } from '../../../components/ui/useToast'
import { formatDateShort, formatTime } from '../../../lib/format'
import { TicketPass } from '../components/TicketPass'

/** Entrada a pantalla completa: QR grande para la puerta y descarga del PDF. */
export function TicketDetailPage() {
  const { ticketId } = useParams()
  const { data: ticket, isPending, error, refetch } = useTicket(ticketId)
  const download = useDownloadTicketPdf()
  const toast = useToast()

  function downloadPdf() {
    if (!ticket) return
    download.mutate(ticket, {
      onSuccess: () => toast.show({ title: 'PDF descargado', description: `entrada-${ticket.code}.pdf` }),
      onError: (err) => toast.show({ title: 'No se pudo descargar el PDF', description: errorMessage(err), tone: 'error' }),
    })
  }

  return (
    <div className="bg-primary-50">
      <section className="mx-auto flex max-w-md flex-col gap-5 px-4 pt-6 pb-12 sm:pt-10">
        <BackLink to="/mis-entradas">Mis entradas</BackLink>

        {isPending ? (
          <div aria-busy="true" className="flex flex-col gap-5">
            <span className="sr-only" role="status">
              Cargando la entrada
            </span>
            <Skeleton className="h-[42rem] rounded-2xl" />
            <Skeleton className="h-13 rounded-full" />
          </div>
        ) : error ? (
          isApiError(error) && error.status === 404 ? (
            <EmptyState
              title="No encontramos esta entrada"
              description="Puede que el enlace esté incompleto o que la entrada sea de otra cuenta. Revisa tus entradas."
              action={
                <ButtonLink to="/mis-entradas" viewTransition variant="brand">
                  Ver mis entradas
                </ButtonLink>
              }
            />
          ) : (
            <ErrorState error={error} onRetry={() => void refetch()} title="No pudimos cargar la entrada" />
          )
        ) : (
          <>
            <TicketPass ticket={ticket} />

            {ticket.status === 'used' && ticket.usedAt ? (
              <p className="rounded-2xl bg-white px-5 py-4 text-center font-semibold text-fg">
                Usada el {formatDateShort(ticket.usedAt)} a las {formatTime(ticket.usedAt)}
              </p>
            ) : ticket.status === 'cancelled' ? (
              <p className="rounded-2xl bg-white px-5 py-4 text-center font-semibold text-fg">
                Esta entrada fue anulada y no sirve para ingresar.
              </p>
            ) : (
              <p className="flex items-start gap-3 px-1 text-fg">
                <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary-600">
                  <rect x="3" y="3" width="5" height="5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.7" />
                  <rect x="12" y="3" width="5" height="5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.7" />
                  <rect x="3" y="12" width="5" height="5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.7" />
                  <path d="M12 12h2v2h-2zM15 15h2v2h-2z" fill="currentColor" />
                </svg>
                <span>Muestra este QR en la puerta. Cada entrada se usa una sola vez.</span>
              </p>
            )}

            <Button size="lg" className="w-full" onClick={downloadPdf} loading={download.isPending}>
              {download.isPending ? 'Descargando PDF' : 'Descargar PDF'}
            </Button>

            <p className="text-center text-sm">
              <Link to={`/compras/${ticket.orderId}`} viewTransition>
                Ver la compra
              </Link>
            </p>
          </>
        )}
      </section>
    </div>
  )
}
