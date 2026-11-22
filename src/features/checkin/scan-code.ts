import { formatDateLong, formatRelativeDay, formatTime } from '../../lib/format'

/** Forma de los códigos de entrada: EY-XXXX-XXXX. */
export const CODE_PATTERN = /^[A-Z0-9]{2}-[A-Z0-9]{4}-[A-Z0-9]{4}$/

/**
 * Da forma al código mientras se escribe: mayúsculas, solo letras y números,
 * y guiones en su lugar. "ey jp7kq9xd" → "EY-JP7K-Q9XD".
 */
export function formatCodeInput(value: string): string {
  const chars = value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 10)
  return [chars.slice(0, 2), chars.slice(2, 6), chars.slice(6, 10)].filter(Boolean).join('-')
}

/**
 * Extrae el código de lo que lee la cámara. El QR puede traer solo el código
 * o una URL que lo contiene; si no se reconoce la forma, se envía tal cual
 * y el servidor decide.
 */
export function codeFromScan(data: string): string {
  const match = data.toUpperCase().match(/[A-Z0-9]{2}-[A-Z0-9]{4}-[A-Z0-9]{4}/)
  return match ? match[0] : data.trim().toUpperCase()
}

export function isToday(iso: string): boolean {
  const d = new Date(iso)
  const now = new Date()
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
}

/** "Hoy, 20:00" · "Mañana, 19:30" · "sábado 21 de noviembre, 19:30" */
export function eventWhen(iso: string): string {
  const relative = formatRelativeDay(iso)
  const day = relative === 'hoy' || relative === 'mañana' ? relative : formatDateLong(iso).replace(',', '')
  return `${day.charAt(0).toUpperCase()}${day.slice(1)}, ${formatTime(iso)}`
}

/** "hoy a las 20:14", "ayer a las 23:50" o "el sábado 21 de noviembre a las 20:14" */
export function entryMoment(iso: string): string {
  const relative = formatRelativeDay(iso)
  const day = relative === 'hoy' || relative === 'ayer' ? relative : `el ${formatDateLong(iso).replace(',', '')}`
  return `${day} a las ${formatTime(iso)}`
}
