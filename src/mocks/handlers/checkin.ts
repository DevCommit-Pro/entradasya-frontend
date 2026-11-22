import { HttpResponse, http } from 'msw'
import type { CheckinInput, CheckinResult, CheckinStats } from '../../api/types'
import { db } from '../db'
import { hasRole, userFromRequest } from '../token'
import { api, fail, forbidden, isNonEmptyString, latency, notFound, readBody, unauthorized } from './utils'

export const checkinHandlers = [
  /** checkin consulta a tickets si el código existe, si es de este evento y si ya se usó. */
  http.post(api('/checkin'), async ({ request }) => {
    await latency(250, 550)
    const user = userFromRequest(request)
    if (!user) return unauthorized()
    if (!hasRole(user, 'doorman')) return forbidden()

    const body = await readBody<CheckinInput>(request)
    if (!body || !isNonEmptyString(body.code) || !isNonEmptyString(body.eventId)) {
      return fail(400, 'invalid_request', 'Escribe o escanea el código de la entrada e intenta de nuevo.')
    }
    const { code, eventId } = body
    const normalized = code.trim().toUpperCase()
    const checkedAt = new Date().toISOString()
    const ticket = db.state.tickets.find((t) => t.code === normalized)

    const base: CheckinResult = {
      result: 'rejected',
      reason: null,
      code: normalized,
      holderName: ticket?.holderName ?? null,
      sectorName: ticket?.sectorName ?? null,
      ticketEventName: ticket?.eventName ?? null,
      firstEntryAt: null,
      checkedAt,
    }

    if (!ticket || ticket.status === 'cancelled') return HttpResponse.json({ ...base, reason: 'invalid' })
    if (ticket.eventId !== eventId) return HttpResponse.json({ ...base, reason: 'wrong_event' })
    if (ticket.status === 'used') {
      return HttpResponse.json({ ...base, reason: 'already_used', firstEntryAt: ticket.usedAt })
    }

    ticket.status = 'used'
    ticket.usedAt = checkedAt
    db.state.checkins.push({
      code: ticket.code,
      eventId,
      holderName: ticket.holderName,
      sectorName: ticket.sectorName,
      at: checkedAt,
      doormanName: user.name,
    })
    db.commit()
    return HttpResponse.json({ ...base, result: 'allowed' })
  }),

  http.get(api('/checkin/events/:id/stats'), async ({ params, request }) => {
    await latency()
    const user = userFromRequest(request)
    if (!user) return unauthorized()
    if (!hasRole(user, 'doorman', 'organizer')) return forbidden()
    const event = db.state.events.find((e) => e.id === params.id)
    if (!event) return notFound('el evento')

    const records = db.state.checkins.filter((c) => c.eventId === event.id)
    const stats: CheckinStats = {
      eventId: event.id,
      entered: (db.state.baseEntered[event.id] ?? 0) + records.length,
      // Emitidas = entradas de la semilla y de las compras + línea base de ventas (no `capacity − available`,
      // que también cuenta reservas pendientes).
      issued:
        event.sectors.reduce((acc, s) => acc + (db.state.soldBaseline[s.id]?.sold ?? 0), 0) +
        db.state.tickets.filter((t) => t.eventId === event.id && t.status !== 'cancelled').length,
      recent: records
        .slice()
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, 10)
        .map(({ code, holderName, sectorName, at, doormanName }) => ({ code, holderName, sectorName, at, doormanName })),
    }
    return HttpResponse.json(stats)
  }),
]
