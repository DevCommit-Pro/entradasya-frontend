import { HttpResponse, http } from 'msw'
import type { CreateOrderInput, DailySales, EventItem, Order, SalesStats } from '../../api/types'
import { MAX_TICKETS_PER_ORDER } from '../../lib/labels'
import { db, fromCents, newId, toCents } from '../db'
import { processOrder, waitForOrder } from '../order-processor'
import { hasRole, userFromRequest } from '../token'
import { api, fail, forbidden, isNonEmptyString, latency, notFound, readBody, unauthorized } from './utils'

const DAY = 86_400_000
/** Bolivia es UTC−4 todo el año. */
const BOLIVIA_OFFSET_MS = -4 * 3_600_000
/** Cuánto espera POST /orders antes de responder 202 (el frontend corta a los 8 s). */
const POST_BUDGET_MS = 2_500
const MAX_IDEMPOTENCY_KEY = 128

// ---------- estadísticas (§8.8, §20.3) ----------
function boliviaDay(timestamp: number): string {
  return new Date(timestamp + BOLIVIA_OFFSET_MS).toISOString().slice(0, 10)
}

/**
 * 14 días terminando hoy (o en la fecha del evento si ya pasó). La línea base se
 * reparte con una curva creciente; las órdenes pagadas suman en su día real.
 */
function dailySales(event: EventItem, baselineSold: number, paid: Order[]): DailySales[] {
  const end = Math.min(Date.now(), Date.parse(event.date))
  const days = 14
  const seed = [...event.id].reduce((acc, c) => acc + c.charCodeAt(0), 0)
  const weights = Array.from({ length: days }, (_, i) => 1 + i * 0.35 + ((seed * (i + 3)) % 7) / 3)
  const total = weights.reduce((a, b) => a + b, 0)
  let assigned = 0
  const series = weights.map((w, i) => {
    const value = i === days - 1 ? baselineSold - assigned : Math.floor((baselineSold * w) / total)
    assigned += value
    return { date: boliviaDay(end - (days - 1 - i) * DAY), sold: Math.max(0, value) }
  })
  for (const order of paid) {
    const day = series.find((d) => d.date === boliviaDay(Date.parse(order.createdAt)))
    if (day) day.sold += order.quantity
  }
  return series
}

/** Ventas = órdenes pagadas (importe histórico) + línea base. Nunca `capacity − available`. */
function statsFor(event: EventItem): SalesStats {
  const paid = db.state.orders.filter((o) => o.eventId === event.id && o.status === 'paid')
  let baselineSold = 0
  const bySector = event.sectors.map((s) => {
    const baseline = db.state.soldBaseline[s.id]
    const orders = paid.filter((o) => o.sectorId === s.id)
    const sold = (baseline?.sold ?? 0) + orders.reduce((acc, o) => acc + o.quantity, 0)
    const revenueCents = (baseline?.revenueCents ?? 0) + orders.reduce((acc, o) => acc + toCents(o.total), 0)
    baselineSold += baseline?.sold ?? 0
    return { sectorId: s.id, sectorName: s.name, price: s.price, sold, capacity: s.capacity, revenueCents }
  })
  return {
    eventId: event.id,
    eventName: event.name,
    eventDate: event.date,
    status: event.status,
    ticketsSold: bySector.reduce((a, s) => a + s.sold, 0),
    capacity: event.sectors.reduce((a, s) => a + s.capacity, 0),
    revenue: fromCents(bySector.reduce((a, s) => a + s.revenueCents, 0)),
    bySector: bySector.map(({ revenueCents, ...rest }) => ({ ...rest, revenue: fromCents(revenueCents) })),
    byDay: dailySales(event, baselineSold, paid),
  }
}

// ---------- validación e idempotencia (§20.1, §21.2) ----------
interface NormalizedPurchase {
  eventId: string
  sectorId: string
  quantity: number
  card: { number: string; holder: string; expiry: string; cvc: string }
}

/** Valida y normaliza el cuerpo. Devuelve un error listo para responder o la compra normalizada. */
function normalizePurchase(body: Partial<CreateOrderInput> | null): Response | NormalizedPurchase {
  if (!body || !isNonEmptyString(body.eventId) || !isNonEmptyString(body.sectorId)) {
    return fail(400, 'invalid_request', 'Elige el evento y el sector de tus entradas.')
  }
  const { quantity } = body
  if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_TICKETS_PER_ORDER) {
    return fail(400, 'invalid_quantity', `Puedes comprar entre 1 y ${MAX_TICKETS_PER_ORDER} entradas por compra.`)
  }
  const card = body.card
  const number = typeof card?.number === 'string' ? card.number.replace(/\s/g, '') : ''
  const holder = typeof card?.holder === 'string' ? card.holder.trim().replace(/\s+/g, ' ') : ''
  const expiry = typeof card?.expiry === 'string' ? card.expiry.trim() : ''
  const cvc = typeof card?.cvc === 'string' ? card.cvc.trim() : ''
  if (!/^\d{13,19}$/.test(number) || !holder || !/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry) || !/^\d{3,4}$/.test(cvc)) {
    return fail(400, 'invalid_request', 'Revisa los datos de la tarjeta: número, titular, vencimiento (MM/AA) y código de seguridad.')
  }
  return { eventId: body.eventId, sectorId: body.sectorId, quantity, card: { number, holder: holder.toUpperCase(), expiry, cvc } }
}

const encoder = new TextEncoder()

/** Resumen sin datos en claro (cyrb53 doble), solo si el navegador no ofrece crypto.subtle. */
function fallbackDigest(text: string): string {
  const hash = (seed: number) => {
    let h1 = 0xdeadbeef ^ seed
    let h2 = 0x41c6ce57 ^ seed
    for (let i = 0; i < text.length; i++) {
      const ch = text.charCodeAt(i)
      h1 = Math.imul(h1 ^ ch, 2654435761)
      h2 = Math.imul(h2 ^ ch, 1597334677)
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16)
  }
  return `${hash(1)}${hash(2)}${hash(3)}`
}

/**
 * Resumen HMAC-SHA-256 del payload normalizado, con un secreto aleatorio de la
 * base simulada. Se guarda solo el resumen: nunca el número ni el CVC.
 */
async function fingerprint(purchase: NormalizedPurchase): Promise<string> {
  const secret = db.state.fingerprintSecret
  const text = JSON.stringify(purchase)
  const subtle = globalThis.crypto?.subtle
  if (!subtle) return fallbackDigest(`${secret}:${text}`)
  const key = await subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const signature = await subtle.sign('HMAC', key, encoder.encode(text))
  return Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Espera el presupuesto y responde: 201 nueva terminada, 200 repetición terminada, 202 en proceso. */
async function respondWithOrder(orderId: string, isNew: boolean) {
  await waitForOrder(orderId, POST_BUDGET_MS)
  const order = db.state.orders.find((o) => o.id === orderId)
  if (!order) {
    return fail(503, 'service_unavailable', 'Los datos de prueba se restablecieron mientras se procesaba la compra. Revisa Mis compras.')
  }
  if (order.processingStatus !== 'completed') {
    return HttpResponse.json(order, { status: 202, headers: { Location: api(`/orders/${order.id}`) } })
  }
  return HttpResponse.json(order, { status: isNew ? 201 : 200 })
}

export const ordersHandlers = [
  http.get(api('/orders/mine'), async ({ request }) => {
    await latency()
    const user = userFromRequest(request)
    if (!user) return unauthorized()
    const mine = db.state.orders
      .filter((o) => o.userId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return HttpResponse.json(mine)
  }),

  http.get(api('/orders/stats'), async ({ request }) => {
    await latency()
    const user = userFromRequest(request)
    if (!user) return unauthorized()
    if (!hasRole(user, 'organizer')) return forbidden()
    const eventId = new URL(request.url).searchParams.get('eventId')
    const mine = db.state.events.filter((e) => e.organizerId === user.id)
    if (eventId) {
      const event = mine.find((e) => e.id === eventId)
      return event ? HttpResponse.json(statsFor(event)) : notFound('el evento')
    }
    return HttpResponse.json(mine.sort((a, b) => a.date.localeCompare(b.date)).map(statsFor))
  }),

  /** Estado actual, aunque siga en proceso. Nunca reejecuta la compra. */
  http.get(api('/orders/:id'), async ({ params, request }) => {
    await latency()
    const user = userFromRequest(request)
    if (!user) return unauthorized()
    const order = db.state.orders.find((o) => o.id === params.id)
    if (!order || order.userId !== user.id) return notFound('la compra')
    return HttpResponse.json(order)
  }),

  /**
   * Crea la orden (o recupera la del mismo intento) y la procesa en segundo
   * plano. Responde al terminar o al agotar ~2,5 s.
   */
  http.post(api('/orders'), async ({ request }) => {
    await latency(120, 250)
    const user = userFromRequest(request)
    if (!user) return unauthorized()
    if (!hasRole(user, 'customer')) return fail(403, 'forbidden', 'Solo las cuentas de cliente pueden comprar entradas.')

    const key = request.headers.get('Idempotency-Key')
    if (!key || key.trim() === '' || key.length > MAX_IDEMPOTENCY_KEY) {
      return fail(400, 'invalid_request', 'Falta la clave de la compra. Recarga la página y vuelve a confirmar la compra.')
    }

    const purchase = normalizePurchase(await readBody<CreateOrderInput>(request))
    if (purchase instanceof Response) return purchase
    const digest = await fingerprint(purchase)

    // Sección crítica: sin `await` entre buscar la clave y registrar la orden,
    // así dos POST concurrentes con la misma clave comparten una sola ejecución.
    const previous = db.state.idempotency.find((r) => r.userId === user.id && r.key === key)
    if (previous) {
      if (previous.fingerprint !== digest) {
        return fail(
          409,
          'idempotency_conflict',
          'Esta compra ya se envió con otros datos. Revisa el estado en Mis compras antes de intentar otra vez.',
        )
      }
      return respondWithOrder(previous.orderId, false)
    }

    const event = db.state.events.find((e) => e.id === purchase.eventId)
    // Cierre de ventas: desde la hora de inicio no se aceptan compras (§20.4).
    if (!event || event.status !== 'published' || Date.now() >= Date.parse(event.date)) {
      return notFound('el evento o ya no está a la venta')
    }
    const sector = event.sectors.find((s) => s.id === purchase.sectorId)
    if (!sector) return notFound('el sector en este evento')

    const order: Order = {
      id: newId('o'),
      userId: user.id,
      eventId: event.id,
      eventName: event.name,
      eventDate: event.date,
      venue: event.venue,
      city: event.city,
      sectorId: sector.id,
      sectorName: sector.name,
      quantity: purchase.quantity,
      // Precio de referencia; la reserva lo reemplaza por su cotización.
      unitPrice: sector.price,
      total: fromCents(toCents(sector.price) * purchase.quantity),
      status: 'pending',
      paymentStatus: 'not_started',
      ticketIssuanceStatus: 'not_started',
      processingStatus: 'processing',
      rejectionReason: null,
      cardLast4: purchase.card.number.slice(-4),
      emailSent: false,
      ticketIds: [],
      createdAt: new Date().toISOString(),
    }
    db.state.orders.push(order)
    db.state.idempotency.push({ userId: user.id, key, fingerprint: digest, orderId: order.id })
    db.commit()

    void processOrder(order.id)
    return respondWithOrder(order.id, true)
  }),
]
