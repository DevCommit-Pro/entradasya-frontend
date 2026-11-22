import type {
  CheckinReason,
  EventCategory,
  EventStatus,
  Order,
  OrderRejection,
  OrderStatus,
  PaymentStatus,
  ProcessingStatus,
  Role,
  TicketIssuanceStatus,
  TicketStatus,
} from '../api/types'

/** Textos visibles para los valores de la API. Único lugar donde se traducen. */

export const roleLabel: Record<Role, string> = {
  customer: 'Cliente',
  organizer: 'Organizador',
  doorman: 'Portero',
}

export const categoryLabel: Record<EventCategory, string> = {
  concert: 'Conciertos',
  sports: 'Deportes',
  theater: 'Teatro',
  fair: 'Ferias',
  talk: 'Charlas',
}

/** Singular, para etiquetas de un evento. */
export const categorySingular: Record<EventCategory, string> = {
  concert: 'Concierto',
  sports: 'Partido',
  theater: 'Teatro',
  fair: 'Feria',
  talk: 'Charla',
}

export const eventStatusLabel: Record<EventStatus, string> = {
  draft: 'Borrador',
  published: 'Publicado',
  cancelled: 'Cancelado',
}

export const orderStatusLabel: Record<OrderStatus, string> = {
  pending: 'Pendiente',
  paid: 'Pagada',
  rejected: 'Rechazada',
  cancelled: 'Cancelada',
}

export const orderRejectionLabel: Record<OrderRejection, string> = {
  sold_out: 'Agotado: no quedan entradas suficientes en ese sector.',
  payment_declined: 'El pago fue rechazado. Las entradas se liberaron para otras personas.',
}

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  not_started: 'Pago sin iniciar',
  pending: 'Pago en proceso',
  approved: 'Pago aprobado',
  declined: 'Pago rechazado',
  unknown: 'Pago por verificar',
}

export const ticketIssuanceStatusLabel: Record<TicketIssuanceStatus, string> = {
  not_started: 'Entradas sin emitir',
  pending: 'Preparando entradas',
  issued: 'Entradas listas',
  failed: 'Entradas por recuperar',
}

export const processingStatusLabel: Record<ProcessingStatus, string> = {
  processing: 'En proceso',
  completed: 'Terminada',
  recovery_required: 'En revisión',
}

export const ticketStatusLabel: Record<TicketStatus, string> = {
  valid: 'Sin usar',
  used: 'Usada',
  cancelled: 'Anulada',
}

export const checkinReasonLabel: Record<CheckinReason, string> = {
  invalid: 'Código inválido',
  wrong_event: 'Entrada de otro evento',
  already_used: 'Entrada ya utilizada',
}

export const CITIES = ['La Paz', 'Santa Cruz', 'Cochabamba', 'Sucre'] as const

export const CATEGORIES: EventCategory[] = ['concert', 'sports', 'theater', 'fair', 'talk']

/** Máximo de entradas por compra. */
export const MAX_TICKETS_PER_ORDER = 6

// ---------- presentación de una orden (§21.3) ----------

export type OrderTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

export interface OrderPresentation {
  title: string
  description: string
  tone: OrderTone
  /** Solo con `ticketIssuanceStatus === 'issued'`: recién entonces hay entradas que mostrar. */
  showTickets: boolean
  /**
   * Se puede ofrecer otra compra explícita (con una clave nueva): solo si la
   * orden terminó (`completed`) y fue rechazada. Nunca ante `recovery_required`.
   */
  canRetryPurchase: boolean
  /** La orden ya no cambiará (`processingStatus === 'completed'`): se puede dejar de consultar. */
  isFinal: boolean
}

type PresentationText = Pick<OrderPresentation, 'title' | 'description' | 'tone'>

function describeOrder(order: Order): PresentationText {
  const { status, paymentStatus, ticketIssuanceStatus, processingStatus } = order
  const recovering = processingStatus === 'recovery_required'

  if (status === 'cancelled') {
    return {
      title: 'Compra cancelada',
      description: 'Esta compra se anuló después de realizarse. Revisa tu historial para ver el detalle.',
      tone: 'neutral',
    }
  }

  if (status === 'rejected') {
    if (order.rejectionReason === 'sold_out') {
      return {
        title: 'Agotado',
        description:
          'No quedaban entradas suficientes en ese sector y no se hizo ningún cobro. Elige otro sector o menos entradas.',
        tone: 'warning',
      }
    }
    if (recovering) {
      // Rechazo con liberación pendiente: no afirmar que los cupos se liberaron.
      return {
        title: 'Pago rechazado, entradas por liberar',
        description:
          'Tu banco no aprobó el cobro y no se descontó dinero. Estamos liberando las entradas que habías reservado; revisa el estado de esta compra en Mis compras.',
        tone: 'danger',
      }
    }
    return {
      title: 'Pago rechazado',
      description: 'Tu banco no aprobó el cobro y liberamos las entradas reservadas. Intenta con otra tarjeta.',
      tone: 'danger',
    }
  }

  if (status === 'paid') {
    if (ticketIssuanceStatus === 'issued') {
      return {
        title: 'Pago confirmado',
        description: 'Tus entradas están listas. Muéstralas en la puerta desde Mis entradas o descarga el PDF.',
        tone: 'success',
      }
    }
    if (ticketIssuanceStatus === 'failed' || recovering) {
      return {
        title: 'Pago confirmado, entradas pendientes',
        description:
          'Tu pago está aprobado, pero las entradas todavía no se emitieron. Estamos reintentando sin volver a cobrarte: no pagues de nuevo. Aparecerán en Mis entradas cuando estén listas.',
        tone: 'warning',
      }
    }
    return {
      title: 'Pago confirmado',
      description: 'Estamos preparando tus entradas. Aparecerán aquí en unos segundos.',
      tone: 'success',
    }
  }

  // status === 'pending'
  if (paymentStatus === 'unknown' || (recovering && paymentStatus !== 'not_started')) {
    return {
      title: 'Verificando el pago',
      description:
        'El banco no respondió a tiempo y estamos confirmando si se hizo el cobro. No vuelvas a pagar esta compra: consulta su estado en unos minutos.',
      tone: 'warning',
    }
  }
  if (recovering) {
    return {
      title: 'Verificando la reserva',
      description:
        'No pudimos confirmar la reserva de tus entradas y no se hizo ningún cobro. Consulta el estado de esta compra en unos minutos antes de intentar otra.',
      tone: 'warning',
    }
  }
  if (paymentStatus === 'pending') {
    return {
      title: 'Procesando el pago',
      description: 'Tus entradas están reservadas y estamos confirmando el cobro. No cierres esta pantalla ni vuelvas a pagar.',
      tone: 'info',
    }
  }
  return {
    title: 'Procesando la compra',
    description: 'Estamos reservando tus entradas. Esta pantalla se actualiza sola.',
    tone: 'info',
  }
}

/**
 * Qué mostrar para una orden según la tabla de §21.3 (las 9 situaciones
 * válidas, más `cancelled` y combinaciones intermedias). `emailSent` no
 * interviene: un correo fallido no es un error de compra (ver `orderEmailNotice`).
 */
export function orderPresentation(order: Order): OrderPresentation {
  const isFinal = order.processingStatus === 'completed'
  return {
    ...describeOrder(order),
    showTickets: order.ticketIssuanceStatus === 'issued',
    canRetryPurchase: isFinal && order.status === 'rejected',
    isFinal,
  }
}

/** Aviso informativo cuando las entradas están listas pero el correo no salió. */
export function orderEmailNotice(order: Order): string | null {
  if (order.status !== 'paid' || order.ticketIssuanceStatus !== 'issued' || order.emailSent) return null
  if (order.processingStatus !== 'completed') return null
  return 'No pudimos enviarte el correo de confirmación, pero tu compra es válida. Tus entradas están en Mis entradas.'
}
