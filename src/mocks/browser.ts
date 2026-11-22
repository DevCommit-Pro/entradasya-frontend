import { setupWorker } from 'msw/browser'
import { authHandlers } from './handlers/auth'
import { checkinHandlers } from './handlers/checkin'
import { eventsHandlers } from './handlers/events'
import { ordersHandlers } from './handlers/orders'
import { ticketsHandlers } from './handlers/tickets'
import { resumeOrders } from './order-processor'

export const worker = setupWorker(
  ...authHandlers,
  ...eventsHandlers,
  ...ordersHandlers,
  ...ticketsHandlers,
  ...checkinHandlers,
)

/** Arranca MSW. Las peticiones que no son de la API (fuentes, assets) pasan sin tocar. */
export async function startMocks(): Promise<void> {
  await worker.start({
    onUnhandledFrame: 'bypass',
    quiet: true,
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  })
  // Las compras que quedaron a medias antes de recargar siguen procesándose.
  resumeOrders()
}
