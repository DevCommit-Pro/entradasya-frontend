import type { Order } from '../../../api/types'
import { cn } from '../../../lib/cn'
import { dateParts, formatTime } from '../../../lib/format'

interface TicketStackProps {
  order: Pick<Order, 'eventName' | 'eventDate' | 'venue' | 'sectorName' | 'quantity'>
  /**
   * Entradas todavía sin emitir: una sola silueta punteada, sin animación.
   * Al emitirse, la pantalla de resultado cambia a la pila sólida.
   */
  pending?: boolean
}

/** Posición de cada entrada de atrás hacia adelante (como mucho se dibujan 3). */
const layers = [
  { position: 'rotate-[-7deg] -translate-x-5 translate-y-3', color: 'bg-primary-600' },
  { position: 'rotate-[5deg] translate-x-4 translate-y-1', color: 'bg-primary-800' },
  { position: 'rotate-[-1.5deg]', color: 'bg-primary' },
]

const pendingLayer = {
  position: 'rotate-[-1.5deg]',
  color: 'border-2 border-dashed border-primary-300 bg-primary-pastel-100 text-primary-900',
}

/**
 * Momento de las entradas emitidas: aparecen apiladas una a una. Mientras se
 * preparan, solo su silueta. Es decorativo; los datos reales están en el texto.
 */
export function TicketStack({ order, pending = false }: TicketStackProps) {
  const count = Math.min(order.quantity, 3)
  const visible = pending ? [pendingLayer] : layers.slice(layers.length - count)
  const { day, month, weekday } = dateParts(order.eventDate)

  return (
    <div aria-hidden="true" className="relative mx-auto grid w-[86%] max-w-sm py-6 sm:w-full">
      {visible.map((layer, i) => {
        const front = i === visible.length - 1
        return (
          <div
            key={layer.position}
            className={cn('col-start-1 row-start-1 w-full', pending ? 'animate-fade' : 'animate-rise', layer.position)}
            style={{ animationDelay: `${i * 140}ms` }}
          >
            <div
              className={cn(
                'grid h-full min-h-48 grid-rows-[1fr_auto_1fr] overflow-hidden rounded-2xl ticket-notches',
                !pending && 'text-on-primary',
                layer.color,
              )}
            >
              <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-3">
                {front && (
                  <>
                    <p className="font-display text-2xl leading-[0.95] font-extrabold tracking-tight text-balance">{order.eventName}</p>
                    <p className="text-right font-display leading-[0.9] font-extrabold">
                      <span className="block text-4xl tabular-nums">{day}</span>
                      <span className="block text-sm">
                        {weekday} {month}
                      </span>
                    </p>
                  </>
                )}
              </div>
              <div className="px-5">
                <div className={cn('h-0 border-t-2 border-dashed', pending ? 'border-primary-300' : 'border-white/35')} />
              </div>
              <div className="flex items-end justify-between gap-4 px-6 pt-3 pb-5 text-sm">
                {front && (
                  <>
                    <span className="flex flex-col">
                      <span className={pending ? 'text-primary-700' : 'text-primary-200'}>{order.venue}</span>
                      <span className="font-semibold">
                        {order.sectorName}, {formatTime(order.eventDate)}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-3 py-1 font-semibold tabular-nums',
                        pending ? 'bg-white text-primary-800' : 'bg-white/15',
                      )}
                    >
                      {order.quantity === 1 ? '1 entrada' : `${order.quantity} entradas`}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
