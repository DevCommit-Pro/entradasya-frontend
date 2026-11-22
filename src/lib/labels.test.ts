import { describe, expect, it } from 'vitest'
import type { Order } from '../api/types'
import { orderPresentation } from './labels'

type States = Pick<Order, 'status' | 'paymentStatus' | 'ticketIssuanceStatus' | 'processingStatus' | 'rejectionReason'>

function order(states: States): Order {
  const issued = states.ticketIssuanceStatus === 'issued'
  return {
    id: 'o-test',
    userId: 'u-cli-1',
    eventId: 'e-tormenta-andina',
    eventName: 'Tormenta Andina en vivo',
    eventDate: '2026-12-01T00:30:00.000Z',
    venue: 'Teatro al Aire Libre Jaime Laredo',
    city: 'La Paz',
    sectorId: 's-ta-pref',
    sectorName: 'Preferencia',
    quantity: 2,
    unitPrice: 260,
    total: 520,
    cardLast4: '4242',
    emailSent: issued,
    ticketIds: issued ? ['t-1', 't-2'] : [],
    createdAt: '2026-11-18T03:00:00.000Z',
    ...states,
  }
}

interface Row {
  situation: string
  states: States
  title: string
  showTickets: boolean
  canRetryPurchase: boolean
  isFinal: boolean
}

/** Las 9 filas de la tabla de §21.3, con lo que la UI debe mostrar en cada una. */
const ROWS: Row[] = [
  {
    situation: 'Reservando cupo',
    states: { status: 'pending', paymentStatus: 'not_started', ticketIssuanceStatus: 'not_started', processingStatus: 'processing', rejectionReason: null },
    title: 'Procesando la compra',
    showTickets: false,
    canRetryPurchase: false,
    isFinal: false,
  },
  {
    situation: 'Esperando pago',
    states: { status: 'pending', paymentStatus: 'pending', ticketIssuanceStatus: 'not_started', processingStatus: 'processing', rejectionReason: null },
    title: 'Procesando el pago',
    showTickets: false,
    canRetryPurchase: false,
    isFinal: false,
  },
  {
    situation: 'Sin cupo confirmado (Agotado)',
    states: { status: 'rejected', paymentStatus: 'not_started', ticketIssuanceStatus: 'not_started', processingStatus: 'completed', rejectionReason: 'sold_out' },
    title: 'Agotado',
    showTickets: false,
    canRetryPurchase: true,
    isFinal: true,
  },
  {
    situation: 'Pago rechazado, cupo liberado',
    states: { status: 'rejected', paymentStatus: 'declined', ticketIssuanceStatus: 'not_started', processingStatus: 'completed', rejectionReason: 'payment_declined' },
    title: 'Pago rechazado',
    showTickets: false,
    canRetryPurchase: true,
    isFinal: true,
  },
  {
    situation: 'Pago rechazado, liberación pendiente',
    states: { status: 'rejected', paymentStatus: 'declined', ticketIssuanceStatus: 'not_started', processingStatus: 'recovery_required', rejectionReason: 'payment_declined' },
    title: 'Pago rechazado, entradas por liberar',
    showTickets: false,
    canRetryPurchase: false,
    isFinal: false,
  },
  {
    situation: 'Pago incierto por timeout',
    states: { status: 'pending', paymentStatus: 'unknown', ticketIssuanceStatus: 'not_started', processingStatus: 'recovery_required', rejectionReason: null },
    title: 'Verificando el pago',
    showTickets: false,
    canRetryPurchase: false,
    isFinal: false,
  },
  {
    situation: 'Pago aprobado, preparando entradas',
    states: { status: 'paid', paymentStatus: 'approved', ticketIssuanceStatus: 'pending', processingStatus: 'processing', rejectionReason: null },
    title: 'Pago confirmado',
    showTickets: false,
    canRetryPurchase: false,
    isFinal: false,
  },
  {
    situation: 'Pago aprobado, emisión fallida o incierta',
    states: { status: 'paid', paymentStatus: 'approved', ticketIssuanceStatus: 'failed', processingStatus: 'recovery_required', rejectionReason: null },
    title: 'Pago confirmado, entradas pendientes',
    showTickets: false,
    canRetryPurchase: false,
    isFinal: false,
  },
  {
    situation: 'Compra lista',
    states: { status: 'paid', paymentStatus: 'approved', ticketIssuanceStatus: 'issued', processingStatus: 'completed', rejectionReason: null },
    title: 'Pago confirmado',
    showTickets: true,
    canRetryPurchase: false,
    isFinal: true,
  },
]

describe('orderPresentation (tabla de §21.3)', () => {
  it.each(ROWS)('$situation → «$title»', ({ states, title, showTickets, canRetryPurchase, isFinal }) => {
    const presentation = orderPresentation(order(states))
    expect(presentation.title).toBe(title)
    expect(presentation.showTickets).toBe(showTickets)
    expect(presentation.canRetryPurchase).toBe(canRetryPurchase)
    expect(presentation.isFinal).toBe(isFinal)
  })

  it('solo muestra entradas con ticketIssuanceStatus issued, aunque la orden esté pagada', () => {
    const paidRows = ROWS.filter((r) => r.states.status === 'paid')
    for (const row of paidRows) {
      expect(orderPresentation(order(row.states)).showTickets).toBe(row.states.ticketIssuanceStatus === 'issued')
    }
  })

  it('nunca ofrece volver a pagar con recovery_required', () => {
    for (const row of ROWS.filter((r) => r.states.processingStatus === 'recovery_required')) {
      expect(orderPresentation(order(row.states)).canRetryPurchase).toBe(false)
    }
  })

  it('no afirma que los cupos se liberaron mientras la liberación sigue pendiente', () => {
    const pending = ROWS.find((r) => r.situation === 'Pago rechazado, liberación pendiente')!
    const { description } = orderPresentation(order(pending.states))
    expect(description).not.toMatch(/liberamos las entradas/i)
    expect(description).toMatch(/estamos liberando/i)
  })

  it('emailSent false no cambia la presentación de una compra lista', () => {
    const ready = ROWS.find((r) => r.situation === 'Compra lista')!
    const withMail = orderPresentation({ ...order(ready.states), emailSent: true })
    const withoutMail = orderPresentation({ ...order(ready.states), emailSent: false })
    expect(withoutMail).toEqual(withMail)
  })
})
