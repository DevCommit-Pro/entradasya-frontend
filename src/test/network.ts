import { env } from '../config/env'
import { server } from './server'

/** Una petición vista por MSW, con su cuerpo ya leído. */
export interface RecordedRequest {
  method: string
  /** Ruta sin la base de la API ni la query: `/orders/o-123`. */
  path: string
  headers: Headers
  body: unknown
  /** `performance.now()` al salir la petición. */
  at: number
}

function relativePath(url: string): string {
  const { pathname } = new URL(url)
  const base = new URL(env.apiUrl).pathname
  return pathname.startsWith(base) ? pathname.slice(base.length) : pathname
}

async function readBody(request: Request): Promise<unknown> {
  const text = await request.text()
  if (!text) return undefined
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

/**
 * Registra cada petición que sale hacia la API (listener `request:start` de MSW).
 * `stop()` deja de escuchar; el setup quita todos los listeners en cada `afterEach`.
 */
export function recordRequests() {
  const requests: RecordedRequest[] = []
  const pending: Array<Promise<void>> = []

  const listener = ({ request }: { request: Request }) => {
    const entry: RecordedRequest = {
      method: request.method,
      path: relativePath(request.url),
      headers: new Headers(request.headers),
      body: undefined,
      at: performance.now(),
    }
    requests.push(entry)
    pending.push(
      readBody(request.clone()).then((body) => {
        entry.body = body
      }),
    )
  }
  server.events.on('request:start', listener)

  return {
    requests,
    /** Peticiones que coinciden con el método y la ruta (string exacto o RegExp). */
    filter(method: string, path: string | RegExp): RecordedRequest[] {
      return requests.filter(
        (r) => r.method === method && (typeof path === 'string' ? r.path === path : path.test(r.path)),
      )
    },
    count(method: string, path: string | RegExp): number {
      return this.filter(method, path).length
    },
    /** Espera a que se lean los cuerpos registrados hasta ahora. */
    async settled(): Promise<void> {
      await Promise.all(pending)
    },
    stop(): void {
      server.events.removeListener('request:start', listener)
    },
  }
}
