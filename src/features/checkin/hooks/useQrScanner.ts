import { useCallback, useEffect, useRef, useState } from 'react'
import type QrScanner from 'qr-scanner'

export type CameraStatus =
  /** Revisando si el dispositivo tiene cámara. */
  | 'checking'
  /** Pidiendo permiso y abriendo la cámara. */
  | 'starting'
  | 'on'
  /** La apagó el portero. */
  | 'off'
  /** El navegador no da acceso a la cámara (o la página no es segura). */
  | 'unsupported'
  | 'no-camera'
  | 'denied'
  | 'error'

function canUseCamera(): boolean {
  return typeof window !== 'undefined' && window.isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia)
}

/** qr-scanner devuelve "Camera not found." también cuando se niega el permiso: se consulta aparte. */
async function permissionDenied(): Promise<boolean> {
  try {
    const status = await navigator.permissions.query({
      name: 'camera' as PermissionName,
    })
    return status.state === 'denied'
  } catch {
    return false
  }
}

/**
 * Lector de QR con la cámara trasera. La librería se carga con import dinámico,
 * así no pesa fuera de la portería. Al montar, enciende la cámara si existe.
 *
 * `onDecode` recibe el texto crudo del QR cada vez que lo lee (varias veces por
 * segundo mientras esté a la vista): quien lo usa decide cuándo ignorarlo.
 */
export function useQrScanner(onDecode: (data: string) => void) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const regionRef = useRef<HTMLDivElement>(null)
  const scannerRef = useRef<QrScanner | null>(null)
  /** Cada arranque tiene su número: si cambió, la respuesta asíncrona ya no vale. */
  const runRef = useRef(0)
  const onDecodeRef = useRef(onDecode)
  const [status, setStatus] = useState<CameraStatus>(() => (canUseCamera() ? 'checking' : 'unsupported'))

  useEffect(() => {
    onDecodeRef.current = onDecode
  })

  const start = useCallback(async () => {
    const video = videoRef.current
    if (!video || !canUseCamera()) return
    const run = ++runRef.current
    setStatus('starting')
    try {
      const { default: Scanner } = await import('qr-scanner')
      if (!(await Scanner.hasCamera())) {
        if (run === runRef.current) setStatus('no-camera')
        return
      }
      if (run !== runRef.current) return
      scannerRef.current ??= new Scanner(video, (result) => onDecodeRef.current(result.data), {
        returnDetailedScanResult: true,
        highlightScanRegion: true,
        overlay: regionRef.current ?? undefined,
        preferredCamera: 'environment',
        maxScansPerSecond: 8,
      })
      await scannerRef.current.start()
      if (run === runRef.current) setStatus('on')
    } catch {
      if (run !== runRef.current) return
      setStatus((await permissionDenied()) ? 'denied' : 'error')
    }
  }, [])

  const stop = useCallback(() => {
    runRef.current++
    scannerRef.current?.stop()
    setStatus('off')
  }, [])

  useEffect(() => {
    if (canUseCamera()) void start()
    return () => {
      runRef.current++
      scannerRef.current?.destroy()
      scannerRef.current = null
    }
  }, [start])

  return { videoRef, regionRef, status, start, stop }
}
