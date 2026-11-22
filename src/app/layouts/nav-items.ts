import type { Role } from '../../api/types'

export interface NavItem {
  to: string
  label: string
  /** Marca activo solo con coincidencia exacta. */
  end?: boolean
}

/** Navegación principal según el rol. */
export function navItemsFor(role: Role | null): NavItem[] {
  switch (role) {
    case 'customer':
      return [
        { to: '/', label: 'Cartelera', end: true },
        { to: '/mis-entradas', label: 'Mis entradas' },
        { to: '/mis-compras', label: 'Mis compras' },
      ]
    case 'organizer':
      return [
        { to: '/organizador', label: 'Mis eventos', end: true },
        { to: '/organizador/eventos/nuevo', label: 'Crear evento' },
        { to: '/', label: 'Ver cartelera', end: true },
      ]
    case 'doorman':
      return [
        { to: '/porteria', label: 'Portería' },
        { to: '/', label: 'Cartelera', end: true },
      ]
    default:
      return [{ to: '/', label: 'Cartelera', end: true }]
  }
}
