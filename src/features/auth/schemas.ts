import { z } from 'zod'

const email = z
  .string()
  .trim()
  .min(1, 'Escribe tu correo electrónico.')
  .email('Revisa el correo: debe tener la forma nombre@dominio.com.')

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Escribe tu contraseña.'),
})

export type LoginValues = z.infer<typeof loginSchema>

export const PASSWORD_MIN_LENGTH = 8

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Escribe tu nombre y apellido.')
    .max(80, 'Acorta tu nombre a 80 caracteres o menos.'),
  email,
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `Usa al menos ${PASSWORD_MIN_LENGTH} caracteres en tu contraseña.`)
    .max(72, 'Usa 72 caracteres o menos en tu contraseña.'),
})

export type RegisterValues = z.infer<typeof registerSchema>

/** Solo se vuelve a rutas internas: evita redirigir a otro sitio con `?next=`. */
export function safeNext(next: string | null): string | null {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : null
}
