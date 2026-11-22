import { z } from 'zod'
import { formatNumber } from '../../lib/format'
import { CATEGORIES, CITIES } from '../../lib/labels'

const cities: readonly string[] = CITIES

/** Convierte el texto de un campo numérico; vacío o inválido → NaN (lo rechaza z.number). */
function toNumber(value: string): number {
  const text = value.trim().replace(',', '.')
  return text === '' ? Number.NaN : Number(text)
}

const sectorSchema = z.object({
  /** Presente al editar: el servidor conserva las ventas del sector. */
  id: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(2, 'Escribe el nombre del sector, por ejemplo “General”.')
    .max(40, 'Acorta el nombre del sector a 40 caracteres o menos.'),
  price: z
    .string()
    .transform(toNumber)
    .pipe(
      z
        .number({ error: 'Escribe el precio en Bs, por ejemplo 150. Usa 0 si es gratis.' })
        .min(0, 'El precio no puede ser negativo.')
        .max(100_000, 'Revisa el precio: el máximo es Bs 100.000.'),
    ),
  capacity: z
    .string()
    .transform(toNumber)
    .pipe(
      z
        .number({ error: 'Escribe cuántas entradas tiene el sector, por ejemplo 500.' })
        .int('El cupo es una cantidad entera de entradas, sin decimales.')
        .min(1, 'El cupo debe ser de al menos 1 entrada.')
        .max(200_000, 'Revisa el cupo: el máximo es 200.000 entradas.'),
    ),
})

interface SchemaOptions {
  /**
   * Publicar exige fecha futura (§20.4). Al guardar un borrador no se exige.
   * Con `originalDate`, la fecha guardada se acepta tal cual: editar los textos de
   * un evento publicado que ya pasó no obliga a moverlo.
   */
  requireFutureDate: boolean
  /** Fecha guardada, en formato `datetime-local`. */
  originalDate?: string
  /** Cupos ocupados (vendidos + reservados) por id de sector: el cupo no puede bajar de ahí. */
  occupiedById?: ReadonlyMap<string, number>
}

export const PAST_DATE_MESSAGE = 'La fecha ya pasó. Para publicar, elige una fecha y hora futuras.'

export function eventFormSchema({ requireFutureDate, originalDate, occupiedById }: SchemaOptions) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(3, 'Escribe el nombre del evento (al menos 3 letras).')
      .max(80, 'Acorta el nombre a 80 caracteres o menos.'),
    description: z
      .string()
      .trim()
      .min(20, 'Cuenta de qué se trata el evento en al menos 20 caracteres.')
      .max(1000, 'Acorta la descripción a 1.000 caracteres o menos.'),
    category: z.enum(CATEGORIES, { error: 'Elige una categoría.' }),
    date: z
      .string()
      .min(1, 'Elige la fecha y la hora de inicio.')
      .refine((value) => !Number.isNaN(Date.parse(value)), 'Revisa la fecha: usa el formato día/mes/año y la hora.')
      .refine(
        (value) => !requireFutureDate || value === originalDate || Date.parse(value) > Date.now(),
        PAST_DATE_MESSAGE,
      ),
    venue: z
      .string()
      .trim()
      .min(3, 'Escribe el lugar, por ejemplo “Teatro Municipal”.')
      .max(80, 'Acorta el lugar a 80 caracteres o menos.'),
    city: z.string().refine((value) => cities.includes(value), 'Elige la ciudad del evento.'),
    imageUrl: z.string().nullable(),
    sectors: z
      .array(sectorSchema)
      .min(1, 'Agrega al menos un sector con precio y cupo.')
      .max(12, 'Un evento puede tener hasta 12 sectores.')
      .superRefine((sectors, ctx) => {
        const seen = new Set<string>()
        sectors.forEach((sector, index) => {
          const key = sector.name.trim().toLowerCase()
          if (!key) return
          if (seen.has(key)) {
            ctx.addIssue({
              code: 'custom',
              path: [index, 'name'],
              message: 'Ya hay un sector con este nombre. Usa otro, por ejemplo “VIP 2”.',
            })
          }
          seen.add(key)
          const occupied = sector.id ? (occupiedById?.get(sector.id) ?? 0) : 0
          if (sector.capacity < occupied) {
            ctx.addIssue({
              code: 'custom',
              path: [index, 'capacity'],
              message: `Este sector tiene ${formatNumber(occupied)} entradas ocupadas (vendidas + reservadas). Usa un cupo de ${formatNumber(occupied)} o más.`,
            })
          }
        })
      }),
  })
}

export type EventFormSchema = ReturnType<typeof eventFormSchema>
/** Valores del formulario tal como se escriben (precios y cupos como texto). */
export type EventFormInput = z.input<EventFormSchema>
/** Valores validados, listos para armar el `EventInput`. */
export type EventFormValues = z.output<EventFormSchema>
export type SectorFormInput = EventFormInput['sectors'][number]
