import { act, screen, waitFor, within } from '@testing-library/react'
import { HttpResponse, delay, getResponse, http } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { db } from '../../mocks/db'
import { api } from '../../mocks/handlers/utils'
import { getSessionSnapshot } from '../../session/session-store'
import { CHECKOUT_EVENT_ID, fillCard, payButtons, waitForResult } from '../../test/checkout'
import { recordRequests } from '../../test/network'
import { renderApp } from '../../test/render'
import { handlers, server } from '../../test/server'
import { loginAs } from '../../test/session'

/**
 * Compra y sondeo con la UI real (§20.1, §21.2–§21.4): las rutas de
 * `app/router.tsx`, los hooks de `api/queries` y los handlers de MSW.
 */

const ORDER_GET = /^\/orders\/o-/

function ordersOfCustomer(): number {
  return db.state.orders.filter((o) => o.userId === 'u-cli-1').length
}

/** Nada en pantalla ofrece pagar otra vez ni otra compra. */
function expectNoRepurchase() {
  expect(screen.queryByRole('button', { name: /^Pagar/ })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Intentar con otra tarjeta' })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Elegir otro sector' })).not.toBeInTheDocument()
}

describe('Compra: doble clic e idempotencia en la UI', () => {
  it('un doble clic en “Pagar” (y un clic en el otro botón) envía un solo POST /orders', async () => {
    loginAs('customer')
    const net = recordRequests()
    const { user, location } = renderApp(`/comprar/${CHECKOUT_EVENT_ID}`)
    await fillCard(user)
    const before = ordersOfCustomer()

    const [summaryPay, mobilePay] = payButtons()
    await user.dblClick(summaryPay)
    if (mobilePay.isConnected) await user.click(mobilePay)

    await waitForResult(location)
    expect(net.count('POST', '/orders')).toBe(1)
    expect(ordersOfCustomer()).toBe(before + 1)
  })

  it('una ráfaga de clics en “Pagar” antes de que React vuelva a dibujar envía un solo POST /orders', async () => {
    loginAs('customer')
    const net = recordRequests()
    const { user, location } = renderApp(`/comprar/${CHECKOUT_EVENT_ID}`)
    await fillCard(user)
    const before = ordersOfCustomer()

    // Los clics llegan en el mismo turno: el formulario todavía no se deshabilitó ni se desmontó.
    const [summaryPay, mobilePay] = payButtons()
    act(() => {
      summaryPay.click()
      summaryPay.click()
      mobilePay.click()
    })

    await waitForResult(location)
    expect(net.count('POST', '/orders')).toBe(1)
    expect(ordersOfCustomer()).toBe(before + 1)
  })

  it.each([
    {
      cause: 'error de red',
      lose: () => HttpResponse.error(),
      message: /Se cortó la conexión/,
    },
    {
      cause: 'tiempo agotado',
      lose: async () => {
        await delay('infinite')
        return HttpResponse.error()
      },
      message: /El servidor tardó demasiado/,
    },
  ])(
    'con $cause tras registrar la orden, muestra el estado incierto y “Reintentar” repite el POST con la misma clave y el mismo payload: una sola orden',
    async ({ lose, message }) => {
      loginAs('customer')
      // El servidor crea la orden, pero la respuesta se pierde (§20.1: “pago con respuesta perdida”).
      server.use(
        http.post(
          api('/orders'),
          async ({ request }) => {
            await getResponse(handlers, request.clone())
            return lose()
          },
          { once: true },
        ),
      )
      const net = recordRequests()
      const { user, location } = renderApp(`/comprar/${CHECKOUT_EVENT_ID}`)
      await fillCard(user)
      const before = ordersOfCustomer()

      await user.click(payButtons()[0])

      const alert = await screen.findByRole('alert', { name: 'No sabemos si la compra se registró' }, { timeout: 8_000 })
      expect(alert).toHaveTextContent(message)
      // No es un rechazo: no hay resultado de pago ni formulario para volver a pagar.
      expect(screen.queryByText(/Pago rechazado/)).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /^Pagar/ })).not.toBeInTheDocument()
      expect(ordersOfCustomer()).toBe(before + 1)

      await user.click(within(alert).getByRole('button', { name: 'Reintentar' }))
      const orderId = await waitForResult(location)
      await net.settled()

      const posts = net.filter('POST', '/orders')
      expect(posts).toHaveLength(2)
      const [first, second] = posts
      expect(first.headers.get('Idempotency-Key')).toBeTruthy()
      expect(second.headers.get('Idempotency-Key')).toBe(first.headers.get('Idempotency-Key'))
      expect(second.body).toEqual(first.body)

      // Una sola orden, y es la que se creó en el primer envío.
      expect(ordersOfCustomer()).toBe(before + 1)
      const key = first.headers.get('Idempotency-Key')!
      const records = db.state.idempotency.filter((r) => r.key === key)
      expect(records).toHaveLength(1)
      expect(records[0].orderId).toBe(orderId)
      expect(db.state.reservations.filter((r) => r.orderId === orderId)).toHaveLength(1)
    },
  )
})

describe('Resultado de la compra: sondeo de GET /orders/:id', () => {
  it('202 seguido de completed: con slowProcessing la pantalla sondea y termina en “Pago confirmado” con las entradas', async () => {
    db.setSetting('slowProcessing', true)
    loginAs('customer')
    const net = recordRequests()
    const postStatuses: number[] = []
    server.events.on('response:mocked', ({ request, response }) => {
      if (request.method === 'POST' && request.url.endsWith('/orders')) postStatuses.push(response.status)
    })
    const { user, location } = renderApp(`/comprar/${CHECKOUT_EVENT_ID}`)
    await fillCard(user)

    await user.click(payButtons()[0])
    const orderId = await waitForResult(location)
    expect(postStatuses).toEqual([202])

    // Mientras no termina: estado en proceso, sin entradas.
    expect(await screen.findByText('Actualizando…')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Ver mis entradas' })).not.toBeInTheDocument()

    await screen.findByRole('heading', { name: 'Pago confirmado' }, { timeout: 20_000 })
    await waitFor(() => expect(screen.getByRole('link', { name: 'Ver mis entradas' })).toBeInTheDocument(), {
      timeout: 5_000,
    })
    expect(screen.queryByText('Actualizando…')).not.toBeInTheDocument()

    const order = db.state.orders.find((o) => o.id === orderId)!
    expect(order).toMatchObject({ status: 'paid', ticketIssuanceStatus: 'issued', processingStatus: 'completed' })
    expect(net.count('GET', `/orders/${orderId}`)).toBeGreaterThanOrEqual(1)
    expect(net.count('POST', '/orders')).toBe(1)
  }, 40_000)

  it('paid con emisión fallida (ticketIssuanceFails): no muestra entradas ni ofrece volver a pagar', async () => {
    db.setSetting('ticketIssuanceFails', true)
    loginAs('customer')
    const { user, location } = renderApp(`/comprar/${CHECKOUT_EVENT_ID}`)
    await fillCard(user)

    await user.click(payButtons()[0])
    const orderId = await waitForResult(location)

    await screen.findByRole('heading', { name: 'Pago confirmado, entradas pendientes' }, { timeout: 8_000 })
    expect(screen.getByText(/no pagues de nuevo/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Ver mis entradas' })).not.toBeInTheDocument()
    expectNoRepurchase()
    expect(screen.getByRole('button', { name: 'Consultar estado' })).toBeInTheDocument()
    expect(db.state.orders.find((o) => o.id === orderId)).toMatchObject({
      status: 'paid',
      ticketIssuanceStatus: 'failed',
      processingStatus: 'recovery_required',
      ticketIds: [],
    })
  })

  it.each([
    { id: 'o-demo-emision-fallida', title: 'Pago confirmado, entradas pendientes' },
    { id: 'o-demo-emitiendo', title: 'Pago confirmado' },
  ])('$id (pagada, entradas sin emitir): no muestra entradas ni un botón de volver a pagar', async ({ id, title }) => {
    loginAs('customer')
    renderApp(`/compras/${id}`)

    await screen.findByRole('heading', { name: title }, { timeout: 5_000 })
    expect(screen.queryByRole('link', { name: 'Ver mis entradas' })).not.toBeInTheDocument()
    expectNoRepurchase()
  })

  it('recovery_required (o-demo-pago-incierto): solo “Consultar estado” y Mis compras; a los 30 s deja de sondear y “Consultar estado” hace un GET, nunca un POST', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    loginAs('customer')
    const net = recordRequests()
    const { user } = renderApp('/compras/o-demo-pago-incierto', { advanceTimers: vi.advanceTimersByTime })

    await screen.findByRole('heading', { name: 'Verificando el pago' }, { timeout: 5_000 })
    expect(screen.getByText(/No vuelvas a pagar esta compra/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Consultar estado' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir a Mis compras' })).toBeInTheDocument()
    expectNoRepurchase()
    expect(screen.queryByText(/La compra sigue en proceso/)).not.toBeInTheDocument()

    // Sondea mientras no termine, durante 30 s como máximo.
    await vi.advanceTimersByTimeAsync(31_000)
    await screen.findByText('La compra sigue en proceso. Puedes consultar su estado sin volver a pagar.')
    const polled = net.count('GET', '/orders/o-demo-pago-incierto')
    expect(polled).toBeGreaterThanOrEqual(5)
    expect(polled).toBeLessThanOrEqual(17)

    await vi.advanceTimersByTimeAsync(10_000)
    expect(net.count('GET', '/orders/o-demo-pago-incierto')).toBe(polled)

    await user.click(screen.getByRole('button', { name: 'Consultar estado' }))
    await waitFor(() => expect(net.count('GET', '/orders/o-demo-pago-incierto')).toBe(polled + 1))
    expect(net.count('POST', '/orders')).toBe(0)
    expectNoRepurchase()
  })

  it('una orden en proceso (o-demo-reservando) no ofrece “Consultar estado” mientras sondea; aparece a los 30 s', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    loginAs('customer')
    const net = recordRequests()
    const { user } = renderApp('/compras/o-demo-reservando', { advanceTimers: vi.advanceTimersByTime })

    await screen.findByRole('heading', { name: 'Procesando la compra' }, { timeout: 5_000 })
    expect(screen.getByText('Actualizando…')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Consultar estado' })).not.toBeInTheDocument()

    await vi.advanceTimersByTimeAsync(31_000)
    const check = await screen.findByRole('button', { name: 'Consultar estado' })
    expect(screen.getByText(/La compra sigue en proceso/)).toBeInTheDocument()
    expect(screen.queryByText('Actualizando…')).not.toBeInTheDocument()

    const polled = net.count('GET', '/orders/o-demo-reservando')
    await user.click(check)
    // Consultar reinicia la ventana: vuelve a sondear con GET, nunca con POST.
    await waitFor(() => expect(net.count('GET', '/orders/o-demo-reservando')).toBeGreaterThan(polled))
    expect(net.count('POST', '/orders')).toBe(0)
  })

  it('al cerrar sesión durante el sondeo no se hace ningún GET /orders/:id más', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    loginAs('customer')
    const net = recordRequests()
    const { user } = renderApp('/compras/o-demo-reservando', { advanceTimers: vi.advanceTimersByTime })

    await screen.findByRole('heading', { name: 'Procesando la compra' }, { timeout: 5_000 })
    await vi.advanceTimersByTimeAsync(4_500)
    expect(net.count('GET', ORDER_GET)).toBeGreaterThanOrEqual(2)

    await user.click(screen.getByRole('button', { name: /Camila/ }))
    await user.click(screen.getByRole('menuitem', { name: 'Salir' }))
    const signedOutAt = performance.now()
    expect(getSessionSnapshot().token).toBeNull()

    await vi.advanceTimersByTimeAsync(12_000)
    const after = net.filter('GET', ORDER_GET).filter((r) => r.at >= signedOutAt)
    expect(after).toHaveLength(0)
    expect(screen.queryByRole('heading', { name: 'Procesando la compra' })).not.toBeInTheDocument()
  })
})
