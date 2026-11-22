import type { Order, Ticket } from '../api/types'
import { db, fromCents, isOrderFrozen, newId, newTicketCode, toCents, type MockReservation, type ScenarioKey } from './db'

/**
 * Orquestación simulada de orders (§8.3, §20.1, §21.2–§21.4). Avanza cada orden
 * en segundo plano, paso a paso, guardando cada estado intermedio para que
 * `GET /orders/:id` lo vea:
 *
 *   pending/not_started  → reserva en events con precio cotizado (sin cupo: rejected/sold_out)
 *   pending/pending      → payments (tarjeta terminada en 0000: rechazo + liberar la reserva)
 *   paid/approved        → confirmar la reserva → emisión pending → issued (quantity IDs)
 *   issued               → correo (máx. ~1 s; no bloquea ni revierte) → completed
 *
 * Sin escenarios, los pasos suman ~1–1,5 s (hasta ~2,3 s con el correo caído), así
 * POST /orders responde 201 dentro de su presupuesto de 2,5 s.
 * Los escenarios de `db.state.settings` fuerzan las fallas de §20.1. Cada paso
 * vuelve a leer la orden: si los datos se restablecieron, el proceso se detiene.
 */

const running = new Map<string, Promise<void>>()

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function between(min: number, max: number): number {
  return Math.round(min + Math.random() * (max - min))
}

/** Duración de un paso; con “Procesamiento lento” cada paso tarda entre 1,5 y 2,3 s. */
function stepDelay(min: number, max: number): Promise<void> {
  return sleep(db.state.settings.slowProcessing ? between(1500, 2300) : between(min, max))
}

/** La orden viva en la base actual, solo si sigue en proceso. */
function liveOrder(orderId: string): Order | null {
  const order = db.state.orders.find((o) => o.id === orderId)
  return order && order.processingStatus === 'processing' ? order : null
}

// ---------- events: reservas por orderId (§20.2) ----------
function findReservation(orderId: string): MockReservation | undefined {
  return db.state.reservations.find((r) => r.orderId === orderId)
}

/**
 * Reserva los cupos de la orden y devuelve la cotización. Es idempotente por
 * orderId. Valida publicación, cierre de ventas y cupo en el mismo paso
 * síncrono que descuenta `available` (no hay otra tarea entre medio).
 */
function reserveSeats(order: Order): MockReservation | null {
  const existing = findReservation(order.id)
  if (existing) return existing.status === 'released' ? null : existing

  const event = db.state.events.find((e) => e.id === order.eventId)
  const sector = event?.sectors.find((s) => s.id === order.sectorId)
  // Un evento que dejó de estar a la venta no tiene cupo que reservar.
  if (!event || !sector || event.status !== 'published' || Date.now() >= Date.parse(event.date)) return null
  if (sector.available < order.quantity) return null

  sector.available -= order.quantity
  const unitPriceCents = toCents(sector.price)
  const reservation: MockReservation = {
    orderId: order.id,
    eventId: event.id,
    sectorId: sector.id,
    quantity: order.quantity,
    unitPriceCents,
    totalCents: unitPriceCents * order.quantity,
    status: 'reserved',
    createdAt: new Date().toISOString(),
  }
  db.state.reservations.push(reservation)
  return reservation
}

/** Convierte la reserva en venta sin descontar cupos otra vez. false si no se puede confirmar. */
function confirmReservation(orderId: string): boolean {
  const reservation = findReservation(orderId)
  if (!reservation || reservation.status === 'released') return false
  reservation.status = 'confirmed'
  return true
}

/** Libera la cantidad de la reserva (no la que diga el llamador). Repetirla no suma cupo. */
function releaseReservation(orderId: string): void {
  const reservation = findReservation(orderId)
  if (!reservation || reservation.status !== 'reserved') return
  const sector = db.state.events.find((e) => e.id === reservation.eventId)?.sectors.find((s) => s.id === reservation.sectorId)
  if (sector) sector.available = Math.min(sector.capacity, sector.available + reservation.quantity)
  reservation.status = 'released'
}

// ---------- pasos ----------
async function reserveStep(orderId: string): Promise<void> {
  await stepDelay(200, 350)
  const order = liveOrder(orderId)
  if (!order) return
  const reservation = reserveSeats(order)
  if (!reservation) {
    Object.assign(order, {
      status: 'rejected',
      rejectionReason: 'sold_out',
      paymentStatus: 'not_started',
      ticketIssuanceStatus: 'not_started',
      processingStatus: 'completed',
    } satisfies Partial<Order>)
  } else {
    // La cotización de events manda sobre cualquier precio anterior.
    order.unitPrice = fromCents(reservation.unitPriceCents)
    order.total = fromCents(reservation.totalCents)
    order.paymentStatus = 'pending'
  }
  db.commit()
}

async function paymentStep(orderId: string): Promise<void> {
  if (db.state.settings.paymentTimeout) {
    // payments no contesta: se agota su tiempo y no se sabe si cobró.
    await sleep(db.state.settings.slowProcessing ? 4000 : 3000)
    const order = liveOrder(orderId)
    if (!order) return
    order.paymentStatus = 'unknown'
    order.processingStatus = 'recovery_required'
    db.commit()
    return
  }

  await stepDelay(350, 550)
  const order = liveOrder(orderId)
  if (!order) return

  // Regla fija de payments: la tarjeta terminada en 0000 se rechaza. Idempotente por orderId.
  if (order.cardLast4 === '0000') {
    order.status = 'rejected'
    order.rejectionReason = 'payment_declined'
    order.paymentStatus = 'declined'
    if (db.state.settings.releaseFails) {
      order.processingStatus = 'recovery_required'
    } else {
      releaseReservation(order.id)
      order.processingStatus = 'completed'
    }
    db.commit()
    return
  }

  order.status = 'paid'
  order.paymentStatus = 'approved'
  if (confirmReservation(order.id)) {
    order.ticketIssuanceStatus = 'pending'
  } else {
    // Pagada sin reserva confirmable: no se emite hasta reconciliar.
    order.processingStatus = 'recovery_required'
  }
  db.commit()
}

function confirmStep(order: Order): void {
  if (confirmReservation(order.id)) order.ticketIssuanceStatus = 'pending'
  else order.processingStatus = 'recovery_required'
  db.commit()
}

async function issueStep(orderId: string): Promise<void> {
  await stepDelay(200, 350)
  const order = liveOrder(orderId)
  if (!order) return

  if (db.state.settings.ticketIssuanceFails) {
    order.ticketIssuanceStatus = 'failed'
    order.processingStatus = 'recovery_required'
    db.commit()
    return
  }

  // Idempotente por orderId: si ya se emitieron, se reutilizan.
  let tickets = db.state.tickets.filter((t) => t.orderId === order.id)
  if (tickets.length !== order.quantity) {
    const holder = db.state.users.find((u) => u.id === order.userId)
    const now = new Date().toISOString()
    const fresh: Ticket[] = Array.from({ length: order.quantity - tickets.length }, () => ({
      id: newId('t'),
      code: newTicketCode(),
      orderId: order.id,
      userId: order.userId,
      eventId: order.eventId,
      eventName: order.eventName,
      eventDate: order.eventDate,
      venue: order.venue,
      city: order.city,
      sectorName: order.sectorName,
      holderName: holder?.name ?? '',
      status: 'valid',
      usedAt: null,
      issuedAt: now,
    }))
    db.state.tickets.push(...fresh)
    tickets = [...tickets, ...fresh]
  }
  order.ticketIds = tickets.map((t) => t.id)
  order.ticketIssuanceStatus = 'issued'
  db.commit()
}

async function mailStep(orderId: string): Promise<void> {
  const mailDown = db.state.settings.mailDown
  // notifications tiene como máximo 1 s; si no contesta, la compra sigue siendo válida.
  await sleep(mailDown ? 1000 : db.state.settings.slowProcessing ? 900 : between(150, 300))
  const order = liveOrder(orderId)
  if (!order) return
  order.emailSent = !mailDown
  order.processingStatus = 'completed'
  db.commit()
}

async function releaseStep(orderId: string): Promise<void> {
  await stepDelay(200, 400)
  const order = liveOrder(orderId)
  if (!order) return
  if (db.state.settings.releaseFails) {
    order.processingStatus = 'recovery_required'
  } else {
    releaseReservation(order.id)
    order.processingStatus = 'completed'
  }
  db.commit()
}

async function run(orderId: string): Promise<void> {
  for (;;) {
    const order = liveOrder(orderId)
    if (!order || isOrderFrozen(orderId)) return
    const { status, paymentStatus, ticketIssuanceStatus } = order

    if (status === 'pending' && paymentStatus === 'not_started') await reserveStep(orderId)
    else if (status === 'pending' && paymentStatus === 'pending') await paymentStep(orderId)
    else if (status === 'paid' && ticketIssuanceStatus === 'not_started') confirmStep(order)
    else if (status === 'paid' && ticketIssuanceStatus === 'pending') await issueStep(orderId)
    else if (status === 'paid' && ticketIssuanceStatus === 'issued') await mailStep(orderId)
    else if (status === 'rejected' && paymentStatus === 'declined') await releaseStep(orderId)
    else {
      // Estado que no sabemos continuar: queda para reconciliar, sin inventar un resultado.
      order.processingStatus = 'recovery_required'
      db.commit()
      return
    }
  }
}

// ---------- API del procesador ----------
/** Procesa (o sigue procesando) una orden en segundo plano. Una sola ejecución por orden. */
export function processOrder(orderId: string): Promise<void> {
  const current = running.get(orderId)
  if (current) return current
  const task = run(orderId).finally(() => running.delete(orderId))
  running.set(orderId, task)
  return task
}

/** Espera a que la orden termine de procesarse o a que se agote el presupuesto, lo que pase primero. */
export function waitForOrder(orderId: string, budgetMs: number): Promise<void> {
  const task = running.get(orderId)
  if (!task) return Promise.resolve()
  let timer: ReturnType<typeof setTimeout> | undefined
  return Promise.race([task, new Promise<void>((resolve) => (timer = setTimeout(resolve, budgetMs)))]).finally(() =>
    clearTimeout(timer),
  )
}

/** Retoma las órdenes que quedaron en proceso al recargar la página (salvo las de demostración). */
export function resumeOrders(): void {
  for (const order of db.state.orders) {
    if (order.processingStatus === 'processing' && !isOrderFrozen(order.id)) void processOrder(order.id)
  }
}

/**
 * Reconciliación: al apagar un escenario de falla, las órdenes que quedaron en
 * `recovery_required` por ese escenario vuelven a intentar el paso pendiente
 * (con el mismo orderId: no hay doble cobro ni doble emisión).
 */
function reconcileOrders(): void {
  const { paymentTimeout, ticketIssuanceFails, releaseFails } = db.state.settings
  for (const order of db.state.orders) {
    if (order.processingStatus !== 'recovery_required' || isOrderFrozen(order.id)) continue
    if (order.status === 'pending' && order.paymentStatus === 'unknown' && !paymentTimeout) {
      order.paymentStatus = 'pending'
    } else if (order.status === 'paid' && order.ticketIssuanceStatus === 'failed' && !ticketIssuanceFails) {
      order.ticketIssuanceStatus = 'pending'
    } else if (order.status === 'rejected' && order.paymentStatus === 'declined' && !releaseFails) {
      // releaseStep libera la reserva y completa la orden.
    } else {
      continue
    }
    order.processingStatus = 'processing'
    void processOrder(order.id)
  }
  db.commit()
}

/** Activa o desactiva un escenario de falla. Al desactivarlo, reconcilia las órdenes afectadas. */
export function setScenario(key: ScenarioKey, enabled: boolean): void {
  db.setSetting(key, enabled)
  if (!enabled) reconcileOrders()
}
