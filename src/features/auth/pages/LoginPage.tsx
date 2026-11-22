import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { errorMessage } from '../../../api/http'
import { useLogin } from '../../../api/queries/auth'
import { Button } from '../../../components/ui/Button'
import { describedBy, Field } from '../../../components/ui/Field'
import { Input } from '../../../components/ui/Input'
import { env } from '../../../config/env'
import { homeForRole } from '../../../session/home-for-role'
import { useSession } from '../../../session/useSession'
import { AuthShell } from '../components/AuthShell'
import { DemoAccounts } from '../components/DemoAccounts'
import { PasswordInput } from '../components/PasswordInput'
import { loginSchema, safeNext, type LoginValues } from '../schemas'

export function LoginPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const login = useLogin()
  const { endReason } = useSession()
  // La sesión vive en memoria: si venció o el servidor la rechazó, se explica antes del formulario.
  const sessionEnded = endReason === 'expired' || endReason === 'unauthorized'

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = handleSubmit((values) => {
    login.mutate(values, {
      onSuccess: ({ user }) => navigate(next ?? homeForRole(user.role), { replace: true, viewTransition: true }),
    })
  })

  const registerTo = next ? `/registro?next=${encodeURIComponent(next)}` : '/registro'
  const description = next?.startsWith('/comprar/')
    ? 'Ingresa con tu cuenta para seguir con la compra.'
    : next
      ? 'Ingresa con tu cuenta para abrir la página que pediste.'
      : 'Usa el correo y la contraseña de tu cuenta.'

  return (
    <AuthShell title="Ingresar" description={description}>
      {sessionEnded && !login.isError && (
        <p role="status" className="-mt-2 rounded-xl bg-info-soft p-4 text-gray-900">
          <strong className="font-semibold">Tu sesión venció.</strong> Ingresa de nuevo para continuar.
        </p>
      )}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {login.isError && (
          <div id="login-error" role="alert" className="animate-fade rounded-xl bg-danger-soft p-4 text-sm text-gray-900">
            {errorMessage(login.error)}
          </div>
        )}

        <Field id="login-email" label="Correo electrónico" error={errors.email?.message}>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            invalid={Boolean(errors.email)}
            aria-describedby={describedBy('login-email', undefined, errors.email?.message)}
            {...register('email')}
          />
        </Field>

        <Field id="login-password" label="Contraseña" error={errors.password?.message}>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            invalid={Boolean(errors.password)}
            aria-describedby={describedBy('login-password', undefined, errors.password?.message)}
            {...register('password')}
          />
        </Field>

        <Button id="login-submit" type="submit" size="lg" loading={login.isPending} className="mt-1 w-full">
          Ingresar
        </Button>

        <p className="text-center text-fg-muted">
          ¿Todavía no tienes cuenta?{' '}
          <Link to={registerTo} viewTransition className="font-semibold">
            Crear cuenta
          </Link>
        </p>
      </form>

      {env.useMocks && (
        <DemoAccounts
          onPick={(email, password) => {
            setValue('email', email, { shouldValidate: true })
            setValue('password', password, { shouldValidate: true })
            login.reset()
            document.getElementById('login-submit')?.focus()
          }}
        />
      )}
    </AuthShell>
  )
}
