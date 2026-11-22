import { HttpResponse, http } from 'msw'
import type { LoginInput, RegisterInput } from '../../api/types'
import { db, newId, type MockUser } from '../db'
import { createToken, toPublicUser } from '../token'
import { api, fail, isNonEmptyString, latency, readBody } from './utils'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Correo normalizado: sin espacios en los extremos y en minúsculas (§21.1). */
function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

const invalidCredentials = () =>
  fail(401, 'invalid_credentials', 'El correo o la contraseña no coinciden. Revisa los datos e intenta de nuevo.')

export const authHandlers = [
  http.post(api('/auth/login'), async ({ request }) => {
    await latency(300, 700)
    const body = await readBody<LoginInput>(request)
    if (!body || typeof body.email !== 'string' || typeof body.password !== 'string') {
      return fail(400, 'invalid_request', 'Escribe tu correo y tu contraseña.')
    }
    const email = normalizeEmail(body.email)
    const user = db.state.users.find((u) => u.email === email)
    if (!user || user.password !== body.password) return invalidCredentials()
    return HttpResponse.json({ token: createToken(user), user: toPublicUser(user) })
  }),

  /** El registro público solo crea clientes (§6.1, §21.1). */
  http.post(api('/auth/register'), async ({ request }) => {
    await latency(400, 800)
    const body = await readBody<Omit<RegisterInput, 'role'> & { role?: unknown }>(request)
    if (!body || !isNonEmptyString(body.name) || !isNonEmptyString(body.email) || typeof body.password !== 'string' || !body.password) {
      return fail(400, 'invalid_request', 'Completa tu nombre, correo y contraseña.')
    }
    const name = body.name.trim()
    if (name.length < 2 || name.length > 80) {
      return fail(400, 'invalid_request', 'El nombre debe tener entre 2 y 80 caracteres.')
    }
    const email = normalizeEmail(body.email)
    if (!EMAIL_PATTERN.test(email)) return fail(400, 'invalid_request', 'Revisa el formato del correo, por ejemplo nombre@correo.com.')

    const { role } = body
    if (role === 'organizer' || role === 'doorman') {
      return fail(
        403,
        'forbidden',
        'El registro público solo crea cuentas de cliente. Las cuentas de organizador y de portero las entrega el equipo de EntradasYA!.',
      )
    }
    if (role !== undefined && role !== null && role !== 'customer') {
      return fail(400, 'invalid_request', 'El tipo de cuenta no es válido. Regístrate sin elegir un rol para crear una cuenta de cliente.')
    }

    if (body.password.length < 8) return fail(400, 'weak_password', 'La contraseña debe tener al menos 8 caracteres.')
    if (db.state.users.some((u) => u.email === email)) {
      return fail(409, 'email_taken', 'Ya existe una cuenta con ese correo. Ingresa con tu contraseña.')
    }

    const user: MockUser = { id: newId('u'), name, email, password: body.password, role: 'customer' }
    db.state.users.push(user)
    db.commit()
    return HttpResponse.json({ token: createToken(user), user: toPublicUser(user) }, { status: 201 })
  }),
]
