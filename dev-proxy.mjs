/** Only public API prefixes. This development helper is NOT a deployment gateway. */
export function isPublicApiPath(path) {
  const pathname = new URL(path, 'http://localhost').pathname
  return /^\/api\/(auth|events|orders|tickets|checkin)(?:\/|$)/.test(pathname) && !/(?:\/|%2f)internal(?:\/|%2f|$)/i.test(pathname)
}
export function createDevProxy(useMocks, gateway) {
  if (useMocks) return undefined
  if (gateway) return { '^/api(?:/|$)': { target: gateway, changeOrigin: true } }
  return Object.fromEntries(Object.entries({ auth: 4001, events: 4002, orders: 4003, tickets: 4005, checkin: 4007 }).map(([name, port]) => [
    `^/api/${name}(?:/|\\?|$)`,
    {
      target: `http://127.0.0.1:${port}`, changeOrigin: true, rewrite: path => path.replace(/^\/api/, ''),
      configure: proxy => proxy.on('error', (_error, _request, response) => {
        if ('writeHead' in response && !response.headersSent) {
          response.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
          response.end(JSON.stringify({ error: { code: 'service_unavailable', message: 'El servicio local no responde.' } }))
        }
      }),
    },
  ]))
}
