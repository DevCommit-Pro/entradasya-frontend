import { request } from './http'
import type { CheckinInput, CheckinResult, CheckinStats } from './types'

/** Servicio checkin: valida códigos en la puerta y registra ingresos. */
export const checkinApi = {
  scan: (input: CheckinInput) => request<CheckinResult>('/checkin', { method: 'POST', body: input }),

  stats: (eventId: string, signal?: AbortSignal) =>
    request<CheckinStats>(`/checkin/events/${eventId}/stats`, { signal }),
}
