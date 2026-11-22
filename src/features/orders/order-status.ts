import type { Order } from '../../api/types'
import { orderStatusLabel, processingStatusLabel, type OrderPresentation } from '../../lib/labels'

/**
 * Etiqueta corta del Badge en el historial. Lo que sigue abierto se nombra por
 * su procesamiento (“En proceso”, “En revisión”), no por `status`: una orden
 * rechazada con la liberación pendiente todavía no terminó.
 */
export function orderBadgeLabel(order: Order, presentation: OrderPresentation): string {
  if (order.status === 'cancelled') return orderStatusLabel.cancelled
  if (!presentation.isFinal) return processingStatusLabel[order.processingStatus]
  if (order.status === 'rejected') return order.rejectionReason === 'sold_out' ? 'Agotado' : orderStatusLabel.rejected
  return orderStatusLabel[order.status]
}
