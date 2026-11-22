import { HttpResponse, http } from 'msw'
import type { EventCategory, EventInput, EventItem, EventStatus, Sector } from '../../api/types'
import { db, eventHasCommitments, newId, occupiedSeats, toCents, type MockUser } from '../db'
import { hasRole, userFromRequest } from '../token'
import { api, fail, forbidden, latency, notFound, readBody, unauthorized } from './utils'

const CATEGORIES: EventCategory[] = ['concert', 'sports', 'theater', 'fair', 'talk']
const STATUSES: EventStatus[] = ['draft', 'published', 'cancelled']

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''

/** Importe finito, no negativo y con dos decimales como máximo (§20.3). */
function isMoney(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && Math.abs(toCents(value) - value * 100) < 1e-6
}

/** Validaciones de `EventInput` (§7.6). Devuelve el mensaje del primer error o null. */
function validate(input: Partial<EventInput>): string | null {
  if (!isText(input.name)) return 'El evento necesita un nombre.'
  if (!isText(input.venue) || !isText(input.city)) return 'Indica el lugar y la ciudad del evento.'
  if (typeof input.date !== 'string' || Number.isNaN(Date.parse(input.date))) return 'La fecha del evento no es válida.'
  if (!input.category || !CATEGORIES.includes(input.category)) return 'Elige una categoría válida.'
  if (!Array.isArray(input.sectors) || input.sectors.length === 0) return 'Agrega al menos un sector con precio y cupo.'
  const badSector = input.sectors.some(
    (s) => !isText(s?.name) || !isMoney(s.price) || !Number.isInteger(s.capacity) || s.capacity < 1,
  )
  if (badSector) return 'Cada sector necesita nombre, un precio válido (hasta 2 decimales) y un cupo entero de al menos 1.'
  return null
}

const invalidEvent = (message: string) => fail(400, 'invalid_event', message)

const pastDateForPublish = () =>
  invalidEvent('Para publicar el evento, su fecha debe ser futura. Cámbiala y vuelve a intentar.')

const cancelledLocked = () =>
  fail(409, 'event_cancelled', 'Este evento está cancelado y ya no se puede modificar ni volver a publicar. Crea uno nuevo.')

const cancelWithCommitments = (event: EventItem) =>
  fail(
    409,
    'event_has_commitments',
    `«${event.name}» ya tiene reservas o ventas, así que no se puede cancelar. La anulación con reembolso todavía no está disponible.`,
  )

/**
 * Transiciones compartidas por PUT y PATCH (§20.4): draft → published | cancelled,
 * published → cancelled y el mismo estado (idempotente). Nada más.
 */
function checkTransition(from: EventStatus, to: EventStatus): Response | null {
  if (from === to) return null
  if (from === 'cancelled') return cancelledLocked()
  if (from === 'draft' && (to === 'published' || to === 'cancelled')) return null
  if (from === 'published' && to === 'cancelled') return null
  return fail(409, 'invalid_transition', 'Un evento publicado no puede volver a borrador. Puedes editarlo o cancelarlo.')
}

/** Evento del organizador con sesión. Otro dueño o inexistente → 404 (no se revela que existe). */
function ownEvent(user: MockUser, id: unknown): EventItem | null {
  const event = db.state.events.find((e) => e.id === id)
  return event && event.organizerId === user.id ? event : null
}

const isFuture = (iso: string) => Date.parse(iso) > Date.now()

export const eventsHandlers = [
  // Antes que /events/:id para que "mine" no se lea como un id.
  http.get(api('/events/mine'), async ({ request }) => {
    await latency()
    const user = userFromRequest(request)
    if (!user) return unauthorized()
    if (!hasRole(user, 'organizer')) return forbidden()
    const mine = db.state.events
      .filter((e) => e.organizerId === user.id)
      .sort((a, b) => a.date.localeCompare(b.date))
    return HttpResponse.json(mine)
  }),

  http.get(api('/events'), async ({ request }) => {
    await latency()
    const url = new URL(request.url)
    const q = normalize(url.searchParams.get('q') ?? '')
    const category = url.searchParams.get('category')
    const city = url.searchParams.get('city')
    // Visibilidad: los eventos de hoy siguen en cartelera unas horas (la compra cierra al empezar).
    const since = Date.now() - 6 * 3_600_000

    const list = db.state.events
      .filter((e) => e.status === 'published' && Date.parse(e.date) >= since)
      .filter((e) => !category || e.category === category)
      .filter((e) => !city || e.city === city)
      .filter((e) => !q || normalize(`${e.name} ${e.venue} ${e.city}`).includes(q))
      .sort((a, b) => a.date.localeCompare(b.date))
    return HttpResponse.json(list)
  }),

  http.get(api('/events/:id'), async ({ params, request }) => {
    await latency()
    const event = db.state.events.find((e) => e.id === params.id)
    if (!event) return notFound('el evento')
    if (event.status === 'draft') {
      const user = userFromRequest(request)
      if (!user || user.id !== event.organizerId) return notFound('el evento')
    }
    return HttpResponse.json(event)
  }),

  http.post(api('/events'), async ({ request }) => {
    await latency(400, 800)
    const user = userFromRequest(request)
    if (!user) return unauthorized()
    if (!hasRole(user, 'organizer')) return forbidden()
    const input = await readBody<EventInput>(request)
    if (!input) return invalidEvent('Revisa los datos del evento.')
    const error = validate(input)
    if (error) return invalidEvent(error)
    const valid = input as EventInput

    if (valid.status !== 'draft' && valid.status !== 'published') {
      return invalidEvent('Un evento nuevo solo puede guardarse como borrador o publicarse.')
    }
    if (valid.status === 'published' && !isFuture(valid.date)) return pastDateForPublish()
    if (valid.sectors.some((s) => isText(s.id))) {
      return invalidEvent('Los sectores de un evento nuevo no llevan identificador. Recarga la página e intenta de nuevo.')
    }

    const event: EventItem = {
      id: newId('e'),
      organizerId: user.id,
      name: valid.name.trim(),
      description: (valid.description ?? '').trim(),
      category: valid.category,
      date: new Date(valid.date).toISOString(),
      venue: valid.venue.trim(),
      city: valid.city.trim(),
      imageUrl: valid.imageUrl ?? null,
      status: valid.status,
      featured: false,
      sectors: valid.sectors.map((s) => ({
        id: newId('s'),
        name: s.name.trim(),
        price: s.price,
        capacity: s.capacity,
        available: s.capacity,
      })),
      createdAt: new Date().toISOString(),
    }
    db.state.events.push(event)
    db.commit()
    return HttpResponse.json(event, { status: 201 })
  }),

  http.put(api('/events/:id'), async ({ params, request }) => {
    await latency(400, 800)
    const user = userFromRequest(request)
    if (!user) return unauthorized()
    if (!hasRole(user, 'organizer')) return forbidden()
    const event = ownEvent(user, params.id)
    if (!event) return notFound('el evento')
    if (event.status === 'cancelled') return cancelledLocked()

    const input = await readBody<EventInput>(request)
    if (!input) return invalidEvent('Revisa los datos del evento.')
    const error = validate(input)
    if (error) return invalidEvent(error)
    const valid = input as EventInput
    if (!STATUSES.includes(valid.status)) return invalidEvent('Elige un estado válido para el evento.')

    const transition = checkTransition(event.status, valid.status)
    if (transition) return transition

    const date = new Date(valid.date).toISOString()
    const venue = valid.venue.trim()
    const city = valid.city.trim()
    const committed = eventHasCommitments(event)

    if (valid.status === 'cancelled' && committed) return cancelWithCommitments(event)
    if (committed && (date !== event.date || venue !== event.venue || city !== event.city)) {
      return fail(
        409,
        'event_has_commitments',
        'El evento ya tiene reservas o ventas: no puedes cambiar la fecha, el lugar ni la ciudad. Puedes editar el nombre, la descripción, la imagen y los sectores.',
      )
    }
    // Publicar (o mover la fecha de uno publicado) exige fecha futura. Editar textos de uno pasado, no.
    if (valid.status === 'published' && (event.status !== 'published' || date !== event.date) && !isFuture(date)) {
      return pastDateForPublish()
    }

    // Sectores: IDs únicos y propios; no eliminar ni achicar por debajo de lo ocupado.
    const ids = valid.sectors.map((s) => s.id).filter(isText)
    if (new Set(ids).size !== ids.length) {
      return invalidEvent('Hay sectores repetidos. Recarga la página e intenta de nuevo.')
    }
    if (ids.some((id) => !event.sectors.some((s) => s.id === id))) {
      return invalidEvent('Uno de los sectores no pertenece a este evento. Recarga la página e intenta de nuevo.')
    }
    const removed = event.sectors.find((s) => !ids.includes(s.id) && occupiedSeats(s) > 0)
    if (removed) {
      return fail(
        409,
        'sector_has_sales',
        `El sector ${removed.name} tiene ${occupiedSeats(removed)} entradas entre reservas y ventas, así que no se puede eliminar.`,
      )
    }

    const sectors: Sector[] = []
    for (const s of valid.sectors) {
      const current = isText(s.id) ? event.sectors.find((x) => x.id === s.id) : undefined
      const occupied = current ? occupiedSeats(current) : 0
      if (s.capacity < occupied) {
        return fail(
          409,
          'capacity_below_sold',
          `El sector ${s.name.trim()} ya tiene ${occupied} entradas entre reservas y ventas; el cupo no puede ser menor.`,
        )
      }
      sectors.push({
        id: current?.id ?? newId('s'),
        name: s.name.trim(),
        // El precio nuevo solo afecta compras nuevas: las reservas conservan su cotización.
        price: s.price,
        capacity: s.capacity,
        available: s.capacity - occupied,
      })
    }

    Object.assign(event, {
      name: valid.name.trim(),
      description: (valid.description ?? '').trim(),
      category: valid.category,
      date,
      venue,
      city,
      imageUrl: valid.imageUrl ?? null,
      status: valid.status,
      sectors,
    } satisfies Partial<EventItem>)
    db.commit()
    return HttpResponse.json(event)
  }),

  http.patch(api('/events/:id/status'), async ({ params, request }) => {
    await latency()
    const user = userFromRequest(request)
    if (!user) return unauthorized()
    if (!hasRole(user, 'organizer')) return forbidden()
    const event = ownEvent(user, params.id)
    if (!event) return notFound('el evento')

    const body = await readBody<{ status: EventStatus }>(request)
    const status = body?.status
    if (!status || !STATUSES.includes(status)) return invalidEvent('Elige un estado válido para el evento.')

    const transition = checkTransition(event.status, status)
    if (transition) return transition
    if (status === event.status) return HttpResponse.json(event)

    if (status === 'cancelled' && eventHasCommitments(event)) return cancelWithCommitments(event)
    if (status === 'published') {
      const error = validate(event)
      if (error) return invalidEvent(error)
      if (!isFuture(event.date)) return pastDateForPublish()
    }

    event.status = status
    db.commit()
    return HttpResponse.json(event)
  }),
]
