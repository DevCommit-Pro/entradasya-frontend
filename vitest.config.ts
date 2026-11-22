import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

/**
 * Pruebas automáticas (contrato §21.4). Usan los mismos handlers de MSW que la
 * app en desarrollo, pero en Node (`msw/node`), con jsdom como navegador.
 */
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // En Node, fetch necesita una URL absoluta: la app y los handlers leen la misma base.
    // Sin la barra de datos de prueba ni las cuentas demo: la pantalla es la de producción
    // y MSW reemplaza al backend en la red.
    env: {
      VITE_API_URL: 'http://localhost/api',
      VITE_USE_MOCKS: 'false',
      VITE_API_TIMEOUT_MS: '4000',
    },
    testTimeout: 30_000,
    hookTimeout: 15_000,
  },
})
