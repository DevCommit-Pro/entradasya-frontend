import { screen, waitFor } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect } from 'vitest'

/** Evento publicado y futuro de la semilla, con cupo de sobra en General. */
export const CHECKOUT_EVENT_ID = 'e-tormenta-andina'

/** Espera el formulario de compra y completa la tarjeta (el titular viene del usuario). */
export async function fillCard(user: UserEvent, { number = '4242 4242 4242 4242' }: { number?: string } = {}) {
  await screen.findByRole('heading', { name: 'Comprar entradas' }, { timeout: 5_000 })
  await user.type(screen.getByLabelText('Número de la tarjeta'), number)
  await user.type(screen.getByLabelText('Vencimiento (MM/AA)'), '1230')
  await user.type(screen.getByLabelText('CVC'), '123')
}

/** Botones “Pagar Bs …” (el del resumen y el de la barra móvil, que en jsdom están los dos). */
export function payButtons(): HTMLElement[] {
  return screen.getAllByRole('button', { name: /^Pagar/ })
}

/** Espera a que la app navegue al resultado de la compra y devuelve el id de la orden. */
export async function waitForResult(location: () => { pathname: string }, timeout = 8_000): Promise<string> {
  await waitFor(() => expect(location().pathname).toMatch(/^\/compras\/o-/), { timeout })
  return location().pathname.split('/').pop()!
}
