import { useMutation } from '@tanstack/react-query'
import { useSession } from '../../session/useSession'
import { authApi } from '../auth'
import type { LoginInput, RegisterInput } from '../types'

/** Ingresa y guarda la sesión. */
export function useLogin() {
  const { signIn } = useSession()
  return useMutation({
    mutationFn: (input: LoginInput) => authApi.login(input),
    onSuccess: signIn,
  })
}

/** Crea la cuenta y deja la sesión iniciada. */
export function useRegister() {
  const { signIn } = useSession()
  return useMutation({
    mutationFn: (input: RegisterInput) => authApi.register(input),
    onSuccess: signIn,
  })
}
