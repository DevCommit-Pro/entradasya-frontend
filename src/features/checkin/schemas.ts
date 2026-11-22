import { z } from 'zod'
import { CODE_PATTERN } from './scan-code'

export const manualCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Escribe el código impreso debajo del QR, por ejemplo EY-7K3P-Q9XD.')
    .regex(CODE_PATTERN, 'Completa el código: tiene la forma EY-XXXX-XXXX.'),
})

export type ManualCodeValues = z.infer<typeof manualCodeSchema>
