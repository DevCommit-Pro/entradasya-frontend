import type { EventItem, Order, Role, Ticket } from '../api/types'
import { readJson, removeKey, writeJson } from '../lib/storage'
import checkinsSeed from './data/checkins.json'
import eventsSeed from './data/events.json'
import ordersSeed from './data/orders.json'
import usersSeed from './data/users.json'

/**
 * Base de datos simulada. Se siembra desde `data/*.json` y se guarda en
 * localStorage (solo los datos de prueba; la sesión vive en memoria), así las
 * compras y los eventos creados sobreviven a una recarga. Solo la usan los
 * handlers de MSW, el procesador de órdenes y la barra de desarrollo.
 *
 * Coherencia de la semilla (§20.2, §20.3, §20.7):
 * - `available = capacity − reservas pendientes − ventas confirmadas − soldBaseline`.
 * - `soldBaseline` simula las ventas de personas que no están en la semilla, para
 *   que las estadísticas se vean reales; se calcula para que cuadre con `available`.
 * - Las ventas y los ingresos salen de las órdenes `paid` más esa línea base,
 *   nunca de `capacity − available`.
 * - Solo las órdenes con `ticketIssuanceStatus: issued` tienen entradas.
 *
 * Órdenes de demostración del cliente demo (`u-cli-1`), una por fila de §21.3.
 * Están “congeladas”: no avanzan solas, así se puede abrir cada pantalla en `/compras/<id>`.
 *
 * | ID                            | status   | payment     | tickets     | processing        |
 * |-------------------------------|----------|-------------|-------------|-------------------|
 * | o-demo-reservando             | pending  | not_started | not_started | processing        |
 * | o-demo-pago-pendiente         | pending  | pending     | not_started | processing        |
 * | o-demo-agotado                | rejected | not_started | not_started | completed         |
 * | o-demo-rechazado              | rejected | declined    | not_started | completed         |
 * | o-demo-liberacion-pendiente   | rejected | declined    | not_started | recovery_required |
 * | o-demo-pago-incierto          | pending  | unknown     | not_started | recovery_required |
 * | o-demo-emitiendo              | paid     | approved    | pending     | processing        |
 * | o-demo-emision-fallida        | paid     | approved    | failed      | recovery_required |
 * | o-demo-lista                  | paid     | approved    | issued      | completed         |
 */

export interface MockUser {
  id: string
  name: string
  email: string
  password: string
  role: Role
}

export interface MockCheckin {
  code: string
  eventId: string
  holderName: string
  sectorName: string
  at: string
  doormanName: string
}

/** Reserva de cupos por orden (servicio events, §20.2). */
export interface MockReservation {
  orderId: string
  eventId: string
  sectorId: string
  quantity: number
  /** Cotización autoritativa al reservar, en centavos. */
  unitPriceCents: number
  totalCents: number
  status: 'reserved' | 'confirmed' | 'released'
  createdAt: string
}

/** Registro de idempotencia de POST /orders, por usuario y clave (§20.1). */
export interface MockIdempotencyRecord {
  userId: string
  key: string
  /** Resumen HMAC del payload normalizado. Nunca guarda el número ni el CVC en claro. */
  fingerprint: string
  orderId: string
}

/** Ventas previas de personas fuera de la semilla, por sector. */
export interface MockSoldBaseline {
  eventId: string
  sold: number
  revenueCents: number
}

/** Escenarios de falla deliberados, activables desde la barra “Datos de prueba”. */
export interface MockSettings {
  /** Las compras se completan sin enviar el correo. */
  mailDown: boolean
  /** Cada paso tarda unos segundos: POST /orders responde 202 y hay que consultar. */
  slowProcessing: boolean
  /** payments no responde: la orden queda en pending/unknown/recovery_required, sin liberar cupos. */
  paymentTimeout: boolean
  /** tickets falla después del pago: paid/approved/failed/recovery_required. */
  ticketIssuanceFails: boolean
  /** Con tarjeta terminada en 0000, la liberación falla: rejected/declined/recovery_required. */
  releaseFails: boolean
}

export type ScenarioKey = keyof MockSettings

export const DEFAULT_SETTINGS: MockSettings = {
  mailDown: false,
  slowProcessing: false,
  paymentTimeout: false,
  ticketIssuanceFails: false,
  releaseFails: false,
}

interface DbState {
  version: number
  users: MockUser[]
  events: EventItem[]
  orders: Order[]
  tickets: Ticket[]
  checkins: MockCheckin[]
  reservations: MockReservation[]
  idempotency: MockIdempotencyRecord[]
  /** Por `sectorId`. */
  soldBaseline: Record<string, MockSoldBaseline>
  /** Órdenes de demostración que no avanzan solas. */
  frozenOrderIds: string[]
  /** Secreto aleatorio para el resumen HMAC de idempotencia. */
  fingerprintSecret: string
  baseEntered: Record<string, number>
  settings: MockSettings
}

const KEY = 'ey.mock-db'
/** Subir este número regenera los datos guardados de todos los navegadores. */
const VERSION = 2
const DAY = 86_400_000
const HOUR = 3_600_000
const MINUTE = 60_000

// ---------- dinero ----------
/** Bs → centavos enteros, para no sumar flotantes. */
export function toCents(amount: number): number {
  return Math.round(amount * 100)
}

export function fromCents(cents: number): number {
  return cents / 100
}

// ---------- semilla ----------
interface SeedEvent extends Omit<EventItem, 'date' | 'createdAt' | 'imageUrl'> {
  dayOffset: number
  time: string
}

interface SeedOrder {
  id: string
  userId: string
  eventId: string
  sectorId: string
  quantity: number
  status: Order['status']
  paymentStatus: Order['paymentStatus']
  ticketIssuanceStatus: Order['ticketIssuanceStatus']
  processingStatus: Order['processingStatus']
  rejectionReason: Order['rejectionReason']
  cardLast4: string
  emailSent: boolean
  /** Estado de la reserva de cupos de la orden, o null si nunca se reservó. */
  reservation: MockReservation['status'] | null
  frozen: boolean
  createdDaysAgo: number
  tickets: Array<{ id: string; code: string; usedMinutesAgo: number | null }>
}

function eventDate(dayOffset: number, time: string): string {
  const [h, m] = time.split(':').map(Number)
  const d = new Date()
  d.setHours(h, m, 0, 0)
  return new Date(d.getTime() + dayOffset * DAY).toISOString()
}

function randomSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function seed(): DbState {
  const now = Date.now()
  const users = usersSeed as MockUser[]

  const events: EventItem[] = (eventsSeed as SeedEvent[]).map(({ dayOffset, time, ...rest }) => {
    const date = eventDate(dayOffset, time)
    return {
      ...rest,
      date,
      imageUrl: null,
      createdAt: new Date(new Date(date).getTime() - 45 * DAY).toISOString(),
    }
  })

  const orders: Order[] = []
  const tickets: Ticket[] = []
  const checkins: MockCheckin[] = []
  const reservations: MockReservation[] = []
  const frozenOrderIds: string[] = []

  for (const o of ordersSeed as SeedOrder[]) {
    const event = events.find((e) => e.id === o.eventId)!
    const sector = event.sectors.find((s) => s.id === o.sectorId)!
    const user = users.find((u) => u.id === o.userId)!
    const createdAt = new Date(now - o.createdDaysAgo * DAY - (o.createdDaysAgo >= 1 ? 3 * HOUR : 0)).toISOString()
    const unitPriceCents = toCents(sector.price)

    if (o.frozen) frozenOrderIds.push(o.id)
    if (o.reservation) {
      reservations.push({
        orderId: o.id,
        eventId: event.id,
        sectorId: sector.id,
        quantity: o.quantity,
        unitPriceCents,
        totalCents: unitPriceCents * o.quantity,
        status: o.reservation,
        createdAt,
      })
    }

    orders.push({
      id: o.id,
      userId: o.userId,
      eventId: event.id,
      eventName: event.name,
      eventDate: event.date,
      venue: event.venue,
      city: event.city,
      sectorId: sector.id,
      sectorName: sector.name,
      quantity: o.quantity,
      unitPrice: sector.price,
      total: fromCents(unitPriceCents * o.quantity),
      status: o.status,
      paymentStatus: o.paymentStatus,
      ticketIssuanceStatus: o.ticketIssuanceStatus,
      processingStatus: o.processingStatus,
      rejectionReason: o.rejectionReason,
      cardLast4: o.cardLast4,
      emailSent: o.emailSent,
      ticketIds: o.tickets.map((t) => t.id),
      createdAt,
    })

    for (const t of o.tickets) {
      const usedAt = t.usedMinutesAgo === null ? null : new Date(now - t.usedMinutesAgo * MINUTE).toISOString()
      tickets.push({
        id: t.id,
        code: t.code,
        orderId: o.id,
        userId: o.userId,
        eventId: event.id,
        eventName: event.name,
        eventDate: event.date,
        venue: event.venue,
        city: event.city,
        sectorName: sector.name,
        holderName: user.name,
        status: usedAt ? 'used' : 'valid',
        usedAt,
        issuedAt: createdAt,
      })
      if (usedAt) {
        checkins.push({
          code: t.code,
          eventId: event.id,
          holderName: user.name,
          sectorName: sector.name,
          at: usedAt,
          doormanName: 'Diego Mamani',
        })
      }
    }
  }

  // Línea base: lo ocupado según events.json que no explican las reservas de la semilla.
  const soldBaseline: Record<string, MockSoldBaseline> = {}
  for (const event of events) {
    for (const sector of event.sectors) {
      const seeded = reservations
        .filter((r) => r.sectorId === sector.id && r.status !== 'released')
        .reduce((acc, r) => acc + r.quantity, 0)
      const sold = Math.max(0, sector.capacity - sector.available - seeded)
      sector.available = sector.capacity - sold - seeded
      if (sold > 0) soldBaseline[sector.id] = { eventId: event.id, sold, revenueCents: sold * toCents(sector.price) }
    }
  }

  // Ingresos recientes de otras personas en el evento de hoy, para que la portería se vea en uso.
  const today = events.find((e) => e.id === 'e-jazz-patio')
  if (today) {
    checkinsSeed.recentNames.forEach((name, i) => {
      checkins.push({
        code: `EY-JP${(i + 10).toString(36).toUpperCase()}${i}-${(7 * i + 13).toString(36).toUpperCase()}PX`,
        eventId: today.id,
        holderName: name,
        sectorName: i % 3 === 0 ? 'Mesa' : 'General',
        at: new Date(now - (i * 4 + 2) * MINUTE).toISOString(),
        doormanName: 'Diego Mamani',
      })
    })
  }

  return {
    version: VERSION,
    users,
    events,
    orders,
    tickets,
    checkins,
    reservations,
    idempotency: [],
    soldBaseline,
    frozenOrderIds,
    fingerprintSecret: randomSecret(),
    baseEntered: checkinsSeed.baseEntered as Record<string, number>,
    settings: { ...DEFAULT_SETTINGS },
  }
}

// ---------- estado ----------
function load(): DbState {
  const stored = readJson<DbState>(KEY)
  if (stored && stored.version === VERSION) return stored
  const fresh = seed()
  writeJson(KEY, fresh)
  return fresh
}

let state: DbState = load()

export const db = {
  get state(): DbState {
    return state
  },
  /** Guarda los cambios hechos sobre `db.state`. */
  commit(): void {
    writeJson(KEY, state)
  },
  /** Vuelve a los datos de prueba iniciales (y apaga los escenarios de falla). */
  reset(): void {
    removeKey(KEY)
    state = load()
  },
  setSetting(key: ScenarioKey, value: boolean): void {
    state.settings[key] = value
    writeJson(KEY, state)
  },
}

// ---------- consultas compartidas ----------
/** Cupos ocupados de un sector: reservas pendientes + ventas confirmadas + línea base. */
export function occupiedSeats(sector: { capacity: number; available: number }): number {
  return sector.capacity - sector.available
}

/** true si el evento tiene alguna reserva pendiente o venta (§20.4). */
export function eventHasCommitments(event: EventItem): boolean {
  return event.sectors.some((s) => occupiedSeats(s) > 0)
}

export function isOrderFrozen(orderId: string): boolean {
  return state.frozenOrderIds.includes(orderId)
}

// ---------- utilidades ----------
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function randomChars(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('')
}

export function newId(prefix: string): string {
  return `${prefix}-${randomChars(8).toLowerCase()}`
}

/** Código único de entrada, legible en voz alta: EY-7K3P-Q9XD. */
export function newTicketCode(): string {
  let code: string
  do {
    code = `EY-${randomChars(4)}-${randomChars(4)}`
  } while (state.tickets.some((t) => t.code === code))
  return code
}
