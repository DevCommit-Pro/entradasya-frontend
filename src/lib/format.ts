/**
 * Formatos de la app: moneda en bolivianos y fechas en español de Bolivia.
 */
const LOCALE = 'es-BO'

const money = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'BOB',
  currencyDisplay: 'symbol',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

const integer = new Intl.NumberFormat(LOCALE)

/** 150 → "Bs 150" */
export function formatMoney(amount: number): string {
  return money.format(amount)
}

/** 12500 → "12.500" */
export function formatNumber(value: number): string {
  return integer.format(value)
}

/** "sábado 21 de noviembre" */
export function formatDateLong(iso: string): string {
  return new Date(iso).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })
}

/** "21 nov 2026" */
export function formatDateShort(iso: string): string {
  return new Date(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })
}

/** "20:30" */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', hour12: false })
}

/** "21 nov 2026, 20:30" */
export function formatDateTime(iso: string): string {
  return `${formatDateShort(iso)}, ${formatTime(iso)}`
}

/** Partes de la fecha para carteles: { day: "21", month: "nov", weekday: "sáb" } */
export function dateParts(iso: string): { day: string; month: string; weekday: string; year: string } {
  const d = new Date(iso)
  return {
    day: String(d.getDate()),
    month: d.toLocaleDateString(LOCALE, { month: 'short' }).replace('.', ''),
    weekday: d.toLocaleDateString(LOCALE, { weekday: 'short' }).replace('.', ''),
    year: String(d.getFullYear()),
  }
}

/** "hoy", "mañana", "en 5 días", "hace 3 días" */
export function formatRelativeDay(iso: string): string {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((startOfDay(new Date(iso)) - startOfDay(new Date())) / 86_400_000)
  return new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' }).format(days, 'day')
}

/** Agrupa un código de entrada para leerlo en voz alta: "EY7K3PQ9XD" → "EY-7K3P-Q9XD". */
export function formatTicketCode(code: string): string {
  return code.toUpperCase()
}
