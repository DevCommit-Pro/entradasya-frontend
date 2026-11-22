import { CancelledError } from '@tanstack/react-query'
import { env } from '../config/env'
import { endSession, getSessionEpoch, getToken } from '../session/session-store'
import type { ApiErrorBody } from './types'

/**
 * Cliente HTTP único de la app. Todas las llamadas al backend pasan por aquí:
 * - base URL desde `VITE_API_URL` (Nginx enruta cada /api/<servicio>),
 * - token Bearer automático y headers extra por petición (por ejemplo, `Idempotency-Key`),
 * - tiempo máximo de espera (`VITE_API_TIMEOUT_MS`),
 * - errores normalizados como `ApiError` con un mensaje listo para mostrar,
 * - respuestas de una sesión anterior descartadas con `SessionChangedError`.
 */

export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

/**
 * La sesión cambió (salida, vencimiento u otro ingreso) entre el envío y la
 * respuesta. Extiende `CancelledError` con `silent`, así React Query no la
 * guarda como error de la consulta y nada se repuebla con datos ajenos.
 */
export class SessionChangedError extends CancelledError {
  constructor() {
    super({ silent: true })
    this.name = 'SessionChangedError'
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
type QueryValue = string | number | boolean | null | undefined

export interface RequestOptions {
  method?: Method
  body?: unknown
  query?: Record<string, QueryValue>
  signal?: AbortSignal
  /** Envía el token si hay sesión (por defecto true). */
  auth?: boolean
  /** Headers adicionales de esta petición. */
  headers?: Record<string, string>
}

/** Cuerpo y código HTTP de una respuesta exitosa (2xx). */
export interface ApiResponse<T> {
  data: T
  status: number
  headers: Headers
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = `${env.apiUrl}${path.startsWith('/') ? path : `/${path}`}`
  if (!query) return url
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  }
  const qs = params.toString()
  return qs ? `${url}?${qs}` : url
}

const FALLBACK_MESSAGES: Record<number, string> = {
  400: 'Revisa los datos ingresados e intenta de nuevo.',
  401: 'Tu sesión venció. Ingresa de nuevo para continuar.',
  403: 'Tu cuenta no tiene permiso para hacer esto.',
  404: 'No encontramos lo que buscas.',
  409: 'La operación no se pudo completar porque los datos cambiaron.',
}

/** Mensajes por código de error, si el servidor no manda uno propio. */
const CODE_MESSAGES: Record<string, string> = {
  idempotency_conflict:
    'Esta compra ya se envió con otros datos. Revisa el estado en Mis compras antes de intentar otra vez.',
  event_has_commitments:
    'El evento ya tiene reservas o ventas: no se puede cancelar ni cambiar su fecha, lugar o ciudad. Puedes editar el texto y la imagen.',
  capacity_below_sold:
    'El cupo de un sector no puede ser menor que sus entradas ocupadas (vendidas y reservadas). Sube el cupo e intenta de nuevo.',
  sector_has_sales:
    'Un sector con entradas vendidas o reservadas no se puede quitar. Puedes cambiar su nombre o su precio.',
}

async function toApiError(response: Response): Promise<ApiError> {
  let code = `http_${response.status}`
  let message: string | undefined
  try {
    const body = (await response.json()) as Partial<ApiErrorBody>
    if (body.error?.code) code = body.error.code
    if (body.error?.message) message = body.error.message
  } catch {
    // Respuesta sin JSON: se usa el mensaje por defecto.
  }
  message ??=
    CODE_MESSAGES[code] ??
    FALLBACK_MESSAGES[response.status] ??
    'El servidor no pudo completar la operación. Intenta de nuevo en unos minutos.'
  return new ApiError(response.status, code, message)
}

/** Lanza `SessionChangedError` si la respuesta llegó después de un cambio de sesión. */
function assertSameSession(epoch: number): void {
  if (getSessionEpoch() !== epoch) throw new SessionChangedError()
}

async function send(path: string, options: RequestOptions, accept: string): Promise<{ response: Response; epoch: number }> {
  const { method = 'GET', body, query, signal, auth = true, headers: extra } = options
  const headers: Record<string, string> = { ...extra, Accept: accept }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const token = auth ? getToken() : null
  if (token) headers.Authorization = `Bearer ${token}`
  const epoch = getSessionEpoch()

  const timeout = AbortSignal.timeout(env.timeoutMs)
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: combined,
    })
  } catch (error) {
    assertSameSession(epoch)
    if (timeout.aborted) {
      throw new ApiError(0, 'timeout', 'El servidor tardó demasiado en responder. Intenta de nuevo.')
    }
    if (signal?.aborted) throw error
    throw new ApiError(0, 'network', 'No pudimos conectar con el servidor. Revisa tu conexión e intenta de nuevo.')
  }

  assertSameSession(epoch)
  if (!response.ok) {
    // Solo un 401 de una petición con token cierra la sesión (el login inválido no).
    if (response.status === 401 && token) endSession('unauthorized')
    throw await toApiError(response)
  }
  return { response, epoch }
}

async function readJson<T>(response: Response, epoch: number): Promise<T> {
  const data = response.status === 204 ? (undefined as T) : ((await response.json()) as T)
  assertSameSession(epoch)
  return data
}

/** Petición JSON. Devuelve el cuerpo tipado (o undefined si la respuesta es 204). */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { response, epoch } = await send(path, options, 'application/json')
  return readJson<T>(response, epoch)
}

/**
 * Como `request`, pero devuelve también el código HTTP y los headers, para
 * distinguir 200, 201 y 202 (un 202 con cuerpo es éxito).
 */
export async function requestWithStatus<T>(path: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
  const { response, epoch } = await send(path, options, 'application/json')
  const data = await readJson<T>(response, epoch)
  return { data, status: response.status, headers: response.headers }
}

/** Petición de un archivo (por ejemplo, el PDF de una entrada). */
export async function requestBlob(path: string, options: RequestOptions = {}): Promise<Blob> {
  const { response, epoch } = await send(path, options, '*/*')
  const blob = await response.blob()
  assertSameSession(epoch)
  return blob
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

/** true si la petición se descartó por un cambio de sesión: no hay nada que mostrar. */
export function isSessionChangedError(error: unknown): error is SessionChangedError {
  return error instanceof SessionChangedError
}

/** Mensaje listo para mostrar a partir de cualquier error. */
export function errorMessage(error: unknown): string {
  if (isApiError(error)) return error.message
  if (isSessionChangedError(error)) return 'Tu sesión cambió. Ingresa de nuevo para continuar.'
  return 'Algo salió mal. Intenta de nuevo.'
}
