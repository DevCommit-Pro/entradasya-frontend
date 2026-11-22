import { request } from './http'
import type { AuthResponse, LoginInput, RegisterInput } from './types'

/** Servicio auth: usuarios, roles y emisión del JWT. */
export const authApi = {
  login: (input: LoginInput) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: input, auth: false }),

  register: (input: RegisterInput) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: input, auth: false }),
}
