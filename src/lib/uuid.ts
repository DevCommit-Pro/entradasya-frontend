/**
 * Clave `Idempotency-Key` para un intento de compra (§21.2): un UUID v4.
 *
 * Usa `crypto.randomUUID()` cuando existe. En un contexto no seguro (por
 * ejemplo, al abrir la app desde el celular por la IP de la red local) ese
 * método no está disponible, pero `crypto.getRandomValues` sí: con él se arma
 * el mismo formato v4.
 */
export function createIdempotencyKey(): string {
  const cryptoApi = globalThis.crypto
  if (typeof cryptoApi.randomUUID === 'function') return cryptoApi.randomUUID()

  const bytes = cryptoApi.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40 // versión 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80 // variante RFC 4122
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
