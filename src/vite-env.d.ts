/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL base de la API (por defecto `/api`, servida por Nginx). */
  readonly VITE_API_URL?: string
  /** `true` para usar los mocks de MSW en lugar del backend real. */
  readonly VITE_USE_MOCKS?: string
  /** Tiempo máximo de espera de cada petición, en milisegundos. */
  readonly VITE_API_TIMEOUT_MS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
