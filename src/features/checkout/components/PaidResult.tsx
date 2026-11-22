import type { Order } from '../../../api/types'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { orderEmailNotice, type OrderPresentation } from '../../../lib/labels'
import { useSession } from '../../../session/useSession'
import { EmailNotice } from './EmailNotice'
import { OrderFacts } from './OrderFacts'
import { TicketStack } from './TicketStack'

interface PaidResultProps {
  /** Orden con las entradas emitidas y el proceso terminado. */
  order: Order
  presentation: OrderPresentation
}

/** Compra lista: la celebración contenida (entradas apiladas), el resumen y el acceso a Mis entradas. */
export function PaidResult({ order, presentation }: PaidResultProps) {
  const { user } = useSession()
  const emailNotice = orderEmailNotice(order)

  return (
    <div className="grid items-center gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <TicketStack order={order} />

      <div className="flex flex-col gap-6">
        <div role="status" aria-live="polite" className="flex animate-fade flex-col gap-3">
          <h1 className="text-4xl sm:text-5xl">{presentation.title}</h1>
          <p className="max-w-[52ch] text-lg text-fg-muted">
            {presentation.description}
            {order.emailSent && (
              <>
                {' '}
                También te enviamos la confirmación a{' '}
                {user?.email ? <span className="font-medium text-fg">{user.email}</span> : 'tu correo'}.
              </>
            )}
          </p>
        </div>

        {emailNotice && <EmailNotice message={emailNotice} />}

        <OrderFacts order={order} />

        <div className="flex flex-col gap-3 sm:flex-row">
          <ButtonLink to={`/mis-entradas?orden=${order.id}`} viewTransition size="lg">
            Ver mis entradas
          </ButtonLink>
          <ButtonLink to="/mis-compras" viewTransition variant="secondary" size="lg">
            Ir a Mis compras
          </ButtonLink>
        </div>
      </div>
    </div>
  )
}
