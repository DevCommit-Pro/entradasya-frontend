import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createDevProxy, isPublicApiPath } from './dev-proxy.mjs'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const useMocks = (env.VITE_USE_MOCKS ?? 'true').toLowerCase() === 'true'
  const proxyTarget = env.VITE_DEV_PROXY_TARGET

  return {
    plugins: [react(), tailwindcss(), {
      name: 'local-public-api-only',
      configureServer(server) {
        if (useMocks) return
        server.middlewares.use((req, res, next) => {
          if (/^\/api(?:\/|\?|$)/.test(req.url ?? '') && !isPublicApiPath(req.url ?? '')) {
            res.writeHead(404, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify({ error: { code: 'not_found', message: 'Ruta no pública.' } }))
            return
          }
          next()
        })
      },
    }],
    server: {
      // Optional Nginx; otherwise route directly to the five public services.
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      proxy: createDevProxy(useMocks, proxyTarget),
    },
  }
})
