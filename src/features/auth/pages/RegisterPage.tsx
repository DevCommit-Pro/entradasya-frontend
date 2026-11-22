import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { errorMessage } from '../../../api/http'
import { useRegister } from '../../../api/queries/auth'
import { Button } from '../../../components/ui/Button'
import { describedBy, Field } from '../../../components/ui/Field'
import { Input } from '../../../components/ui/Input'
import { AuthShell } from '../components/AuthShell'
import { PasswordInput } from '../components/PasswordInput'
import { PASSWORD_MIN_LENGTH, registerSchema, safeNext, type RegisterValues } from '../schemas'

const PASSWORD_HINT = `Mínimo ${PASSWORD_MIN_LENGTH} caracteres.`

/**
 * Registro público: solo crea cuentas de cliente (contrato §6.1 y §21.1).
 * Las cuentas de organizador y de portero las entrega el equipo de EntradasYA!.
 */
export function RegisterPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const registerAccount = useRegister()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  })

  const onSubmit = handleSubmit(({ name, email, password }) => {
    registerAccount.mutate(
      { name, email, password },
      {
        // Quien venía de una página (por ejemplo, una compra) vuelve a ella; el resto, a la cartelera.
        onSuccess: () => navigate(next ?? '/', { replace: true, viewTransition: true }),
      },
    )
  })

  const loginTo = next ? `/ingresar?next=${encodeURIComponent(next)}` : '/ingresar'
  const description = next?.startsWith('/comprar/')
    ? 'Crea tu cuenta para seguir con la compra. Tus entradas quedan guardadas con su QR.'
    : 'Con tu cuenta compras entradas para conciertos, partidos y teatro, y las guardas con su QR.'

  return (
    <AuthShell title="Crear cuenta" description={description}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {registerAccount.isError && (
          <div role="alert" className="animate-fade rounded-xl bg-danger-soft p-4 text-sm text-gray-900">
            {errorMessage(registerAccount.error)}
          </div>
        )}

        <Field id="register-name" label="Nombre y apellido" error={errors.name?.message}>
          <Input
            id="register-name"
            autoComplete="name"
            invalid={Boolean(errors.name)}
            aria-describedby={describedBy('register-name', undefined, errors.name?.message)}
            {...register('name')}
          />
        </Field>

        <Field id="register-email" label="Correo electrónico" error={errors.email?.message}>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            invalid={Boolean(errors.email)}
            aria-describedby={describedBy('register-email', undefined, errors.email?.message)}
            {...register('email')}
          />
        </Field>

        <Field id="register-password" label="Contraseña" hint={PASSWORD_HINT} error={errors.password?.message}>
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            invalid={Boolean(errors.password)}
            aria-describedby={describedBy('register-password', PASSWORD_HINT, errors.password?.message)}
            {...register('password')}
          />
        </Field>

        <Button type="submit" size="lg" loading={registerAccount.isPending} className="mt-1 w-full">
          Crear cuenta
        </Button>

        <p className="text-center text-fg-muted">
          ¿Ya tienes cuenta?{' '}
          <Link to={loginTo} viewTransition className="font-semibold">
            Ingresar
          </Link>
        </p>
      </form>

      <p className="border-t border-line pt-5 text-sm text-fg-muted">
        <span className="font-semibold text-fg">¿Organizas eventos o controlas el ingreso?</span> Las cuentas de
        organizador y de portero las entrega el equipo de EntradasYA!. Si ya tienes una,{' '}
        <Link to={loginTo} viewTransition>
          ingresa con ella
        </Link>
        .
      </p>
    </AuthShell>
  )
}
