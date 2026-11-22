import type { ProxyOptions } from 'vite'
export function createDevProxy(useMocks: boolean, gateway?: string): Record<string, ProxyOptions> | undefined
export function isPublicApiPath(path: string): boolean
