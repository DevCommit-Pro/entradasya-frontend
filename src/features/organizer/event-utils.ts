import type { EventItem, EventStatus, Sector } from '../../api/types'
import type { BadgeTone } from '../../components/ui/Badge'

/** Tono del Badge según el estado del evento. */
export const statusTone: Record<EventStatus, BadgeTone> = {
  published: 'success',
  draft: 'neutral',
  cancelled: 'danger',
}

/** Peso máximo de la imagen del evento (se envía como data URL). */
export const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024

/** ISO → valor de `<input type="datetime-local">` en la hora local ("2026-11-28T20:30"). */
export function toLocalInput(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Valor de `datetime-local` → ISO 8601 (UTC). */
export function toIso(local: string): string {
  return new Date(local).toISOString()
}

/** true si el evento ya empezó hace más de 6 horas (igual que la cartelera). */
export function isPast(iso: string): boolean {
  return Date.parse(iso) < Date.now() - 6 * 3_600_000
}

/**
 * Cupos ocupados de un sector: vendidos + reservados (`capacity − available`, §20.3).
 * No sirve para contar ventas ni ingresos: eso sale de las estadísticas de orders.
 */
export function occupiedSeats(sector: Pick<Sector, 'capacity' | 'available'>): number {
  return Math.max(0, sector.capacity - sector.available)
}

/** Cupos ocupados por id de sector. */
export function occupiedBySector(event: EventItem | undefined): Map<string, number> {
  return new Map((event?.sectors ?? []).map((s) => [s.id, occupiedSeats(s)]))
}

/** Cupos ocupados de todo el evento. */
export function occupiedTotal(event: EventItem): number {
  return event.sectors.reduce((sum, s) => sum + occupiedSeats(s), 0)
}

/**
 * true si el evento tiene ventas o reservas: entonces no se puede cancelar ni
 * cambiar su fecha, lugar o ciudad (`event_has_commitments`, §20.4).
 */
export function hasCommitments(event: EventItem | undefined): boolean {
  return Boolean(event?.sectors.some((s) => occupiedSeats(s) > 0))
}

/** true si la fecha (ISO o `datetime-local`) es válida y ya pasó. */
export function isDatePast(value: string): boolean {
  const time = Date.parse(value)
  return !Number.isNaN(time) && time <= Date.now()
}

/** Porcentaje entero, sin pasar de 100. */
export function percent(part: number, total: number): number {
  if (total <= 0) return 0
  return Math.min(100, Math.round((part / total) * 100))
}

/** Lee una imagen como data URL. Rechaza con un mensaje listo para mostrar. */
export function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('El archivo no es una imagen. Elige un JPG, PNG o WebP.'))
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      const mb = (file.size / 1024 / 1024).toLocaleString('es-BO', { maximumFractionDigits: 1 })
      reject(new Error(`La imagen pesa ${mb} MB. Elige una de hasta 1,5 MB o redúcela antes de subirla.`))
      return
    }
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('No pudimos leer la imagen. Prueba con otro archivo.'))
    reader.readAsDataURL(file)
  })
}

/** Marcas "redondas" para el eje de un gráfico: 0 y hasta 4 pasos de 1, 2 o 5 × 10ⁿ. */
export function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0, 1]
  const raw = max / count
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  // Se cuentan entradas: el paso mínimo es 1.
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? raw)
  const ticks: number[] = []
  for (let value = 0; value < max + step; value += step) ticks.push(Math.round(value))
  return ticks
}
