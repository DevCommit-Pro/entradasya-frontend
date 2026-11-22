import { describe, expect, it } from 'vitest'
import { authApi } from '../api/auth'
import { checkinApi } from '../api/checkin'
import { eventsApi } from '../api/events'
import { ApiError, requestWithStatus } from '../api/http'
import { ordersApi } from '../api/orders'
import type { AuthResponse, CreateOrderInput, Order } from '../api/types'
import { createIdempotencyKey } from '../lib/uuid'
import { getSessionSnapshot } from '../session/session-store'
import { loginAs, seedUser } from '../test/session'
import { env } from '../config/env'
import { db, occupiedSeats, type MockUser } from './db'
import { createToken } from './token'

/**
 * Contrato de los mocks (§20 y §21), solo por red: las mismas funciones de
 * `api/` que usa la app, contra los handlers de MSW en Node.
 */

const EVENT_ID = 'e-tormenta-andina'
const SECTOR_ID = 's-ta-gen'

function purchase(overrides: Partial<CreateOrderInput> = {}): CreateOrderInput {
  return {
    eventId: EVENT_ID,
    sectorId: SECTOR_ID,
    quantity: 2,
    card: { number: '4242424242424242', holder: 'Camila Rojas', expiry: '12/30', cvc: '123' },
    ...overrides,
  }
}

/** Promesa rechazada con un ApiError: devuelve el error para revisar status y code. */
async function apiError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise
  } catch (error) {
    if (error instanceof ApiError) return error
    throw error
  }
  throw new Error('Se esperaba un ApiError y la petición respondió bien')
}

/** POST /orders directo con el token de un usuario semilla (para simular dos personas a la vez). */
async function postOrder(user: MockUser, body: CreateOrderInput): Promise<Order> {
  const response = await fetch(`${env.apiUrl}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${createToken(user)}`,
      'Idempotency-Key': createIdempotencyKey(),
    },
    body: JSON.stringify(body),
  })
  expect([200, 201, 202]).toContain(response.status)
  return (await response.json()) as Order
}

function ordersOf(userId: string): Order[] {
  return db.state.orders.filter((o) => o.userId === userId)
}

describe('POST /orders: idempotencia por usuario y clave (§20.1, §21.2)', () => {
  it('la misma clave con el mismo payload devuelve la misma orden (201 y luego 200), sin crear otra', async () => {
    const { user } = loginAs('customer')
    const before = ordersOf(user.id).length
    const key = createIdempotencyKey()

    const first = await ordersApi.create(purchase(), key)
    const second = await ordersApi.create(purchase(), key)

    expect(first.httpStatus).toBe(201)
    expect(second.httpStatus).toBe(200)
    expect(second.order.id).toBe(first.order.id)
    expect(ordersOf(user.id)).toHaveLength(before + 1)
    expect(db.state.reservations.filter((r) => r.orderId === first.order.id)).toHaveLength(1)
    expect(db.state.tickets.filter((t) => t.orderId === first.order.id)).toHaveLength(2)
  })

  it('dos POST simultáneos con la misma clave comparten una sola orden', async () => {
    const { user } = loginAs('customer')
    const before = ordersOf(user.id).length
    const key = createIdempotencyKey()

    const [a, b] = await Promise.all([ordersApi.create(purchase(), key), ordersApi.create(purchase(), key)])

    expect(a.order.id).toBe(b.order.id)
    expect(ordersOf(user.id)).toHaveLength(before + 1)
  })

  it('la misma clave con otro payload responde 409 idempotency_conflict', async () => {
    loginAs('customer')
    const key = createIdempotencyKey()
    await ordersApi.create(purchase(), key)

    const error = await apiError(ordersApi.create(purchase({ quantity: 3 }), key))
    expect(error.status).toBe(409)
    expect(error.code).toBe('idempotency_conflict')

    const otherCard = await apiError(
      ordersApi.create(purchase({ card: { number: '5555555555554444', holder: 'Camila Rojas', expiry: '12/30', cvc: '123' } }), key),
    )
    expect(otherCard.code).toBe('idempotency_conflict')
  })

  it('sin Idempotency-Key responde 400 invalid_request y no crea la orden', async () => {
    const { user } = loginAs('customer')
    const before = ordersOf(user.id).length

    const error = await apiError(requestWithStatus<Order>('/orders', { method: 'POST', body: purchase() }))
    expect(error.status).toBe(400)
    expect(error.code).toBe('invalid_request')

    const tooLong = await apiError(ordersApi.create(purchase(), 'x'.repeat(129)))
    expect(tooLong.status).toBe(400)
    expect(ordersOf(user.id)).toHaveLength(before)
  })

  it('la clave se delimita por usuario: otro cliente con la misma clave crea su propia orden', async () => {
    const key = createIdempotencyKey()
    loginAs('customer', 'u-cli-1')
    const mine = await ordersApi.create(purchase(), key)
    loginAs('customer', 'u-cli-2')
    const theirs = await ordersApi.create(purchase(), key)

    expect(theirs.httpStatus).toBe(201)
    expect(theirs.order.id).not.toBe(mine.order.id)
    expect(theirs.order.userId).toBe('u-cli-2')
  })
})

describe('Reservas: último cupo (§20.2)', () => {
  it('dos compras concurrentes por el último cupo: solo una reserva; la otra queda rejected/sold_out', async () => {
    const event = db.state.events.find((e) => e.id === EVENT_ID)!
    const sector = event.sectors.find((s) => s.id === 's-ta-vip')!
    sector.available = 1
    const occupiedBefore = occupiedSeats(sector)

    // Dos clientes distintos a la vez: cada uno con su token, sin pasar por la sesión de la web.
    const body = purchase({ sectorId: sector.id, quantity: 1 })
    const orders = await Promise.all([postOrder(seedUser('customer', 'u-cli-1'), body), postOrder(seedUser('customer', 'u-cli-2'), body)])

    expect(orders.filter((o) => o.status === 'paid')).toHaveLength(1)
    const rejected = orders.filter((o) => o.status === 'rejected')
    expect(rejected).toHaveLength(1)
    expect(rejected[0].rejectionReason).toBe('sold_out')
    expect(rejected[0].paymentStatus).toBe('not_started')

    const active = db.state.reservations.filter((r) => r.sectorId === sector.id && r.status !== 'released')
    expect(active.filter((r) => orders.some((o) => o.id === r.orderId))).toHaveLength(1)
    expect(sector.available).toBe(0)
    expect(occupiedSeats(sector)).toBe(occupiedBefore + 1)
  })
})

describe('Eventos del organizador: cancelación y transiciones (§20.4)', () => {
  it('cancelar un evento con reservas o ventas responde 409 event_has_commitments y no lo cancela', async () => {
    loginAs('organizer', 'u-org-1')
    const error = await apiError(eventsApi.setStatus(EVENT_ID, 'cancelled'))
    expect(error.status).toBe(409)
    expect(error.code).toBe('event_has_commitments')
    expect(db.state.events.find((e) => e.id === EVENT_ID)!.status).toBe('published')
  })

  it('una transición inválida (publicado → borrador) responde 409', async () => {
    loginAs('organizer', 'u-org-1')
    const error = await apiError(eventsApi.setStatus(EVENT_ID, 'draft'))
    expect(error.status).toBe(409)
    expect(error.code).toBe('invalid_transition')
  })

  it('un evento cancelado no vuelve a publicarse (409) y un borrador sin compromisos sí se cancela', async () => {
    loginAs('organizer', 'u-org-1')
    const reopen = await apiError(eventsApi.setStatus('e-risas-altura', 'published'))
    expect(reopen.status).toBe(409)

    const cancelled = await eventsApi.setStatus('e-altiplano-rock', 'cancelled')
    expect(cancelled.status).toBe('cancelled')
  })
})

describe('Reportes y permisos (§20.5, §21.1)', () => {
  it('las estadísticas de un evento de otro organizador responden 404', async () => {
    loginAs('organizer', 'u-org-1')
    // e-arq-nube es de u-org-2.
    const error = await apiError(ordersApi.eventStats('e-arq-nube'))
    expect(error.status).toBe(404)
    expect(error.code).toBe('not_found')

    const own = await ordersApi.eventStats(EVENT_ID)
    expect(own.eventId).toBe(EVENT_ID)
    const all = await ordersApi.stats()
    expect(all.every((s) => db.state.events.find((e) => e.id === s.eventId)?.organizerId === 'u-org-1')).toBe(true)
  })

  it('un cliente que intenta registrar un ingreso (POST /checkin) recibe 403 y conserva su sesión', async () => {
    const { token } = loginAs('customer')
    const error = await apiError(checkinApi.scan({ code: 'EY-JP7K-Q9XD', eventId: 'e-jazz-patio' }))
    expect(error.status).toBe(403)
    expect(error.code).toBe('forbidden')
    expect(getSessionSnapshot().token).toBe(token)
  })

  it('la orden de otro cliente responde 404 not_found', async () => {
    loginAs('customer', 'u-cli-1')
    // o-1006 es de u-cli-2.
    const error = await apiError(ordersApi.get('o-1006'))
    expect(error.status).toBe(404)
    expect(error.code).toBe('not_found')
  })
})

describe('Registro público (§20.5, §21.1)', () => {
  const base = { name: 'Rosa Choque', password: 'entradas123' }
  let n = 0
  const email = () => `rosa.${++n}.${Date.now()}@correo.bo`

  async function register(body: Record<string, unknown>) {
    return requestWithStatus<AuthResponse>('/auth/register', { method: 'POST', body, auth: false })
  }

  it('sin rol crea una cuenta de cliente (201)', async () => {
    const { status, data } = await register({ ...base, email: email() })
    expect(status).toBe(201)
    expect(data.user.role).toBe('customer')
  })

  it('con role customer también crea una cuenta de cliente (201)', async () => {
    const { status, data } = await register({ ...base, email: email(), role: 'customer' })
    expect(status).toBe(201)
    expect(data.user.role).toBe('customer')
  })

  it.each(['organizer', 'doorman'])('con role %s responde 403 forbidden y no crea la cuenta', async (role) => {
    const address = email()
    const error = await apiError(register({ ...base, email: address, role }))
    expect(error.status).toBe(403)
    expect(error.code).toBe('forbidden')
    expect(db.state.users.some((u) => u.email === address)).toBe(false)
  })

  it.each(['admin', 'cliente', 42])('con un rol desconocido (%s) responde 400 invalid_request', async (role) => {
    const error = await apiError(register({ ...base, email: email(), role }))
    expect(error.status).toBe(400)
    expect(error.code).toBe('invalid_request')
  })

  it('authApi.register envía solo nombre, correo y contraseña', async () => {
    const auth = await authApi.register({ ...base, email: email() })
    expect(auth.user.role).toBe('customer')
  })
})
