import { setupServer } from 'msw/node'
import { authHandlers } from '../mocks/handlers/auth'
import { checkinHandlers } from '../mocks/handlers/checkin'
import { eventsHandlers } from '../mocks/handlers/events'
import { ordersHandlers } from '../mocks/handlers/orders'
import { ticketsHandlers } from '../mocks/handlers/tickets'

/** Los mismos handlers que `mocks/browser.ts`, pero interceptando `fetch` en Node. */
export const handlers = [...authHandlers, ...eventsHandlers, ...ordersHandlers, ...ticketsHandlers, ...checkinHandlers]

export const server = setupServer(...handlers)
