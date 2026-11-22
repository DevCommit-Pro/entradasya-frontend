import type { Ticket } from '../api/types'
import { formatDateLong, formatTime } from '../lib/format'

/**
 * PDF mínimo de una entrada, para que la descarga funcione con los mocks.
 * El PDF real (con QR) lo genera el servicio tickets.
 */
function ascii(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\x20-\x7e]/g, '')
    .replace(/([()\\])/g, '\\$1')
}

export function buildTicketPdf(ticket: Ticket): Blob {
  const lines: Array<[font: 'F1' | 'F2', size: number, y: number, text: string]> = [
    ['F1', 22, 520, 'EntradasYA!'],
    ['F2', 10, 500, 'Entrada valida para un ingreso'],
    ['F1', 16, 440, ticket.eventName],
    ['F2', 12, 415, `${formatDateLong(ticket.eventDate)} - ${formatTime(ticket.eventDate)}`],
    ['F2', 12, 397, `${ticket.venue}, ${ticket.city}`],
    ['F2', 12, 360, `Sector: ${ticket.sectorName}`],
    ['F2', 12, 342, `Titular: ${ticket.holderName}`],
    ['F2', 10, 250, 'Codigo de ingreso'],
    ['F1', 26, 220, ticket.code],
    ['F2', 9, 80, 'Presenta este codigo o su QR en la puerta. Cada entrada se puede usar una sola vez.'],
  ]

  const content = [
    '0.043 0.176 0.569 rg 0 470 420 125 re f',
    '1 1 1 rg',
    ...lines.slice(0, 2).map(([f, s, y, t]) => `BT /${f} ${s} Tf 36 ${y} Td (${ascii(t)}) Tj ET`),
    '0.08 0.08 0.12 rg',
    ...lines.slice(2).map(([f, s, y, t]) => `BT /${f} ${s} Tf 36 ${y} Td (${ascii(t)}) Tj ET`),
    '0.024 0.714 0.831 RG 2 w 36 200 m 384 200 l S',
  ].join('\n')

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 595] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ]

  let pdf = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((body, i) => {
    offsets.push(pdf.length)
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  pdf += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`

  return new Blob([pdf], { type: 'application/pdf' })
}
