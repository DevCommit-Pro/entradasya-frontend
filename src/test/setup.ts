import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { db } from '../mocks/db'
import { endSession } from '../session/session-store'
import { server } from './server'

// jsdom no implementa el scroll; la app lo usa al enviar la compra y al navegar.
Object.defineProperty(window, 'scrollTo', { value: () => {}, writable: true })

// jsdom no tiene `document.startViewTransition`: React Router navega igual y avisa una vez.
// Ese aviso es ruido en las pruebas; cualquier otro se muestra.
const warn = console.warn.bind(console)
console.warn = (...args: unknown[]) => {
  if (typeof args[0] === 'string' && args[0].includes('`viewTransition` option')) return
  warn(...args)
}

beforeAll(() => {
  // Una petición sin handler es un error de la prueba, no se deja pasar a la red.
  server.listen({ onUnhandledFrame: 'error' })
})

beforeEach(() => {
  window.localStorage.clear()
  db.reset()
})

afterEach(() => {
  // Primero desmontar (detiene sondeos y efectos), después cerrar la sesión y limpiar.
  cleanup()
  server.events.removeAllListeners() // los registros de `recordRequests` y otros listeners
  server.resetHandlers()
  endSession()
  vi.useRealTimers()
  db.reset()
  window.localStorage.clear()
})

afterAll(() => {
  server.close()
})
