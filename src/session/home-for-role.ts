import type { Role } from '../api/types'

/** Pantalla de inicio de cada rol después de ingresar. */
export function homeForRole(role: Role): string {
  switch (role) {
    case 'organizer':
      return '/organizador'
    case 'doorman':
      return '/porteria'
    default:
      return '/'
  }
}
