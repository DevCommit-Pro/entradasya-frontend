import { screen, waitFor } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { api, unauthorized } from '../mocks/handlers/utils'
import { db } from '../mocks/db'
import { getSessionSnapshot } from '../session/session-store'
import { recordRequests } from '../test/network'
import { renderApp } from '../test/render'
import { server } from '../test/server'
import { loginAs } from '../test/session'

/** Sesión y permisos en la UI (§21.1, §21.4): 401, 403 y 404. */

/** Cuenta cada cambio de ubicación del router a partir de ahora. */
function countNavigations(router: ReturnType<typeof renderApp>['router']) {
  const seen: string[] = []
  const unsubscribe = router.subscribe((state) => {
    const path = state.location.pathname + state.location.search
    if (seen.at(-1) !== path) seen.push(path)
  })
  return { seen, unsubscribe }
}

describe('401 en una petición protegida', () => {
  it('con token: cierra la sesión y lleva a ingresar, con ?next= para volver', async () => {
    loginAs('customer')
    // El backend rechaza el token (vencido o revocado del lado del servidor).
    server.use(http.get(api('/orders/mine'), () => unauthorized()))
    const net = recordRequests()
    const { location } = renderApp('/mis-compras')

    await waitFor(() => expect(location().pathname).toBe('/ingresar'), { timeout: 5_000 })
    expect(location().search).toBe(`?next=${encodeURIComponent('/mis-compras')}`)
    expect(getSessionSnapshot()).toMatchObject({ token: null, user: null, endReason: 'unauthorized' })
    expect(await screen.findByText('Tu sesión venció.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Ingresar' })).toBeInTheDocument()
    expect(net.count('GET', '/orders/mine')).toBe(1)
  })
})

describe('401 invalid_credentials en el login', () => {
  async function submitWrongPassword(user: ReturnType<typeof renderApp>['user']) {
    await screen.findByRole('heading', { name: 'Ingresar' }, { timeout: 5_000 })
    await user.type(screen.getByLabelText('Correo electrónico'), 'cliente@entradasya.bo')
    await user.type(screen.getByLabelText('Contraseña'), 'no-es-la-clave')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))
  }

  it('muestra el error en el formulario, sin redirecciones ni peticiones repetidas', async () => {
    const net = recordRequests()
    const { user, router, location } = renderApp('/ingresar?next=%2Fmis-compras')
    await screen.findByRole('heading', { name: 'Ingresar' }, { timeout: 5_000 })
    const navigations = countNavigations(router)

    await submitWrongPassword(user)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('El correo o la contraseña no coinciden')
    // Unos segundos después sigue igual: ni otra petición ni otra navegación.
    await new Promise((resolve) => setTimeout(resolve, 1_500))
    expect(net.count('POST', '/auth/login')).toBe(1)
    expect(navigations.seen).toEqual([])
    expect(location().pathname + location().search).toBe('/ingresar?next=%2Fmis-compras')
    expect(getSessionSnapshot().token).toBeNull()
    // No es una sesión vencida: no aparece ese aviso.
    expect(screen.queryByText('Tu sesión venció.')).not.toBeInTheDocument()
    navigations.unsubscribe()
  })

  it('con una sesión abierta, un login fallido no la cierra', async () => {
    const { token } = loginAs('organizer')
    const { epoch } = getSessionSnapshot()
    const { user, location } = renderApp('/ingresar')

    await submitWrongPassword(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('El correo o la contraseña no coinciden')
    expect(getSessionSnapshot()).toMatchObject({ token, epoch, endReason: null })
    expect(location().pathname).toBe('/ingresar')
  })
})

describe('403 por rol', () => {
  it.each([
    { role: 'customer' as const, path: '/organizador' },
    { role: 'customer' as const, path: '/porteria' },
    { role: 'organizer' as const, path: `/comprar/e-tormenta-andina` },
  ])('un $role que abre $path va a /sin-acceso y conserva su sesión', async ({ role, path }) => {
    const { token } = loginAs(role)
    const net = recordRequests()
    const { location } = renderApp(path)

    await screen.findByRole('heading', { name: 'Esta sección es para otro tipo de cuenta' }, { timeout: 5_000 })
    expect(location().pathname).toBe('/sin-acceso')
    expect(getSessionSnapshot().token).toBe(token)
    // La pantalla protegida no llegó a pedir datos.
    expect(net.requests.filter((r) => r.path.startsWith('/orders') || r.path.startsWith('/checkin'))).toHaveLength(0)
  })

  it('sin sesión, una ruta protegida lleva a ingresar con ?next=', async () => {
    const { location } = renderApp('/compras/o-demo-lista')
    await waitFor(() => expect(location().pathname).toBe('/ingresar'), { timeout: 5_000 })
    expect(location().search).toBe(`?next=${encodeURIComponent('/compras/o-demo-lista')}`)
  })
})

describe('404 de un recurso ajeno', () => {
  it('la orden de otro cliente muestra “No encontramos la compra” y deja de consultarla', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    // o-1006 es de u-cli-2; ingresa u-cli-1.
    expect(db.state.orders.find((o) => o.id === 'o-1006')?.userId).toBe('u-cli-2')
    const { token } = loginAs('customer', 'u-cli-1')
    const net = recordRequests()
    renderApp('/compras/o-1006')

    await screen.findByRole('heading', { name: 'No encontramos la compra' }, { timeout: 5_000 })
    expect(screen.getByRole('link', { name: 'Ir a Mis compras' })).toBeInTheDocument()
    expect(screen.queryByText(/Andrea/)).not.toBeInTheDocument()

    const seen = net.count('GET', '/orders/o-1006')
    await vi.advanceTimersByTimeAsync(10_000)
    expect(net.count('GET', '/orders/o-1006')).toBe(seen)
    // Un 404 no cierra la sesión.
    expect(getSessionSnapshot().token).toBe(token)
  })
})

describe('Registro público', () => {
  it('no tiene selector de rol y envía solo nombre, correo y contraseña; la cuenta es de cliente', async () => {
    const net = recordRequests()
    const { user, location } = renderApp('/registro')

    await screen.findByRole('heading', { name: 'Crear cuenta' }, { timeout: 5_000 })
    expect(screen.queryAllByRole('radio')).toHaveLength(0)
    expect(screen.queryAllByRole('combobox')).toHaveLength(0)
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
    expect(document.querySelector('[name="role"]')).toBeNull()

    await user.type(screen.getByLabelText('Nombre y apellido'), 'Rosa Choque')
    await user.type(screen.getByLabelText('Correo electrónico'), 'rosa.choque@correo.bo')
    await user.type(screen.getByLabelText('Contraseña'), 'entradas123')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    await waitFor(() => expect(location().pathname).toBe('/'), { timeout: 5_000 })
    await net.settled()
    const [post] = net.filter('POST', '/auth/register')
    expect(post.body).toEqual({ name: 'Rosa Choque', email: 'rosa.choque@correo.bo', password: 'entradas123' })
    expect(getSessionSnapshot().user).toMatchObject({ email: 'rosa.choque@correo.bo', role: 'customer' })
  })
})
