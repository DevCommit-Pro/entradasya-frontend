/**
 * Acceso seguro a localStorage: nunca lanza (modo privado, almacenamiento bloqueado, Node).
 * Solo lo usa la base simulada de `mocks/db.ts`; la sesión nunca se guarda aquí (§21.1).
 */
export function readJson<T>(key: string): T | null {
  try {
    const value = window.localStorage.getItem(key)
    return value ? (JSON.parse(value) as T) : null
  } catch {
    return null
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Sin almacenamiento disponible: la app sigue funcionando en memoria.
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Ignorado a propósito.
  }
}
