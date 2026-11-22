import { z } from 'zod'
import { MAX_TICKETS_PER_ORDER } from '../../lib/labels'

/** Vencimiento MM/AA vigente (la tarjeta vale hasta el último día de ese mes). */
function isFutureExpiry(value: string): boolean {
  const match = /^(\d{2})\/(\d{2})$/.exec(value)
  if (!match) return false
  const month = Number(match[1])
  const year = 2000 + Number(match[2])
  if (month < 1 || month > 12) return false
  const now = new Date()
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1)
}

/** Formulario de compra: sector, cantidad y tarjeta. */
export const checkoutSchema = z.object({
  sectorId: z.string().min(1, 'Elige un sector para continuar con la compra.'),
  quantity: z
    .number()
    .int()
    .min(1, 'Elige al menos 1 entrada.')
    .max(MAX_TICKETS_PER_ORDER, `Puedes comprar hasta ${MAX_TICKETS_PER_ORDER} entradas por compra.`),
  cardNumber: z
    .string()
    .trim()
    .min(1, 'Escribe el número de la tarjeta.')
    .refine((value) => /^\d{13,19}$/.test(value.replace(/\s/g, '')), 'Revisa el número: debe tener entre 13 y 19 dígitos.'),
  cardHolder: z
    .string()
    .trim()
    .min(1, 'Escribe el nombre tal como aparece en la tarjeta.')
    .min(3, 'Escribe el nombre completo, como aparece en la tarjeta.')
    .regex(/^[\p{L}\s'.-]+$/u, 'Usa solo letras y espacios, como aparece en la tarjeta.'),
  cardExpiry: z
    .string()
    .trim()
    .min(1, 'Escribe el vencimiento en formato MM/AA.')
    .regex(/^\d{2}\/\d{2}$/, 'Usa el formato MM/AA, por ejemplo 08/29.')
    .refine(isFutureExpiry, 'La tarjeta está vencida o el mes no existe. Revisa la fecha.'),
  cardCvc: z
    .string()
    .trim()
    .min(1, 'Escribe el código de seguridad.')
    .regex(/^\d{3,4}$/, 'El código de seguridad tiene 3 o 4 dígitos, al reverso de la tarjeta.'),
})

export type CheckoutValues = z.infer<typeof checkoutSchema>
