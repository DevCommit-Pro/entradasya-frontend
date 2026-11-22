import { HttpResponse, delay } from 'msw'
import { env } from '../../config/env'

/** Ruta completa de un endpoint, respetando VITE_API_URL. */
export function api(path: string): string {
  return `${env.apiUrl}${path}`
}

/** Respuesta de error con el formato común: { error: { code, message } }. */
export function fail(status: number, code: string, message: string) {
  return HttpResponse.json({ error: { code, message } }, { status })
}

export const unauthorized = () => fail(401, 'unauthorized', 'Tu sesión venció. Ingresa de nuevo para continuar.')
export const forbidden = () => fail(403, 'forbidden', 'Tu cuenta no tiene permiso para hacer esto.')
export const notFound = (what: string) => fail(404, 'not_found', `No encontramos ${what}.`)

/** Latencia de red realista. */
export function latency(min = 180, max = 520) {
  return delay(Math.round(min + Math.random() * (max - min)))
}

/** Cuerpo JSON de la petición si es un objeto; null si falta o está mal formado. */
export async function readBody<T extends object>(request: Request): Promise<Partial<T> | null> {
  try {
    const body: unknown = await request.json()
    return body !== null && typeof body === 'object' && !Array.isArray(body) ? (body as Partial<T>) : null
  } catch {
    return null
  }
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}
