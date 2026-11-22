/**
 * Configuración de la app leída de variables de entorno (VITE_*).
 * Ningún otro archivo lee `import.meta.env` directamente.
 */
const raw = import.meta.env

function parseTimeout(value: string | undefined): number {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : 8000
}

export const env = {
  /** URL base de la API, sin barra final. */
  apiUrl: (raw.VITE_API_URL || '/api').replace(/\/+$/, ''),
  /** Si es true, MSW intercepta las peticiones y responde con datos de prueba. */
  useMocks: (raw.VITE_USE_MOCKS ?? 'true').toLowerCase() === 'true',
  /** Tiempo máximo de espera por petición. */
  timeoutMs: parseTimeout(raw.VITE_API_TIMEOUT_MS),
  isDev: raw.DEV,
} as const
