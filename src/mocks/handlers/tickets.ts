import { HttpResponse, http } from 'msw'
import { db } from '../db'
import { buildTicketPdf } from '../pdf'
import { userFromRequest } from '../token'
import { api, latency, notFound, unauthorized } from './utils'

export const ticketsHandlers = [
  http.get(api('/tickets/mine'), async ({ request }) => {
    await latency()
    const user = userFromRequest(request)
    if (!user) return unauthorized()
    const mine = db.state.tickets
      .filter((t) => t.userId === user.id)
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
    return HttpResponse.json(mine)
  }),

  http.get(api('/tickets/:id/pdf'), async ({ params, request }) => {
    await latency(400, 900)
    const user = userFromRequest(request)
    if (!user) return unauthorized()
    const ticket = db.state.tickets.find((t) => t.id === params.id && t.userId === user.id)
    if (!ticket) return notFound('la entrada')
    return new HttpResponse(buildTicketPdf(ticket), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="entrada-${ticket.code}.pdf"`,
      },
    })
  }),

  http.get(api('/tickets/:id'), async ({ params, request }) => {
    await latency()
    const user = userFromRequest(request)
    if (!user) return unauthorized()
    const ticket = db.state.tickets.find((t) => t.id === params.id && t.userId === user.id)
    return ticket ? HttpResponse.json(ticket) : notFound('la entrada')
  }),
]
