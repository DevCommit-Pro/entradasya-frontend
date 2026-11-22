import { useCallback, useEffect, useRef } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { useCheckinStats, useScanTicket } from '../../../api/queries/checkin'
import { useEvent } from '../../../api/queries/events'
import type { CheckinResult } from '../../../api/types'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { ErrorState } from '../../../components/ui/ErrorState'
import { Skeleton } from '../../../components/ui/Skeleton'
import { env } from '../../../config/env'
import { cn } from '../../../lib/cn'
import { CameraPanel } from '../components/CameraPanel'
import { CheckinCounter } from '../components/CheckinCounter'
import { DoorEventHeader } from '../components/DoorEventHeader'
import { ManualCodeForm } from '../components/ManualCodeForm'
import { RecentCheckins } from '../components/RecentCheckins'
import { ScanResultLayer } from '../components/ScanResultLayer'
import { useQrScanner } from '../hooks/useQrScanner'
import { codeFromScan, formatCodeInput } from '../scan-code'

/** Un mismo QR a la vista se ignora hasta que deja de verse por este tiempo. */
const SAME_CODE_WINDOW_MS = 2000

function vibrate(result: CheckinResult['result']) {
  if (typeof navigator.vibrate !== 'function') return
  // Permitido: un toque corto. Rechazado: tres pulsos, se distingue sin mirar.
  navigator.vibrate(result === 'allowed' ? 90 : [160, 80, 160, 80, 160])
}

/** Portería: escanear o escribir el código de una entrada y ver si puede pasar. */
export function DoorScannerPage() {
  const { eventId = '' } = useParams()
  const eventQuery = useEvent(eventId)
  const statsQuery = useCheckinStats(eventId)
  const scan = useScanTicket()
  const { mutate, reset } = scan

  const inputRef = useRef<HTMLInputElement>(null)
  /** Mientras hay un código validándose o un resultado a la vista, la cámara no envía otros. */
  const lockRef = useRef(false)
  const sourceRef = useRef<'camera' | 'manual'>('manual')
  const lastSeenRef = useRef<{ code: string; at: number } | null>(null)

  const submit = useCallback(
    (code: string, source: 'camera' | 'manual') => {
      lockRef.current = true
      sourceRef.current = source
      mutate({ code, eventId }, { onSuccess: (result) => vibrate(result.result) })
    },
    [mutate, eventId],
  )

  const handleDecode = useCallback(
    (data: string) => {
      const code = codeFromScan(data)
      const now = Date.now()
      const last = lastSeenRef.current
      const sameAsLast = last?.code === code
      // Mientras el QR siga a la vista se renueva la marca: no se registra dos veces.
      if (sameAsLast && (lockRef.current || now - last.at < SAME_CODE_WINDOW_MS)) {
        last.at = now
        return
      }
      if (lockRef.current) return
      lastSeenRef.current = { code, at: now }
      submit(code, 'camera')
    },
    [submit],
  )

  const camera = useQrScanner(handleDecode)

  const close = useCallback(() => {
    lockRef.current = false
    reset()
    if (sourceRef.current === 'manual') inputRef.current?.focus({ preventScroll: true })
  }, [reset])

  const retry = useCallback(() => {
    if (scan.variables) mutate(scan.variables, { onSuccess: (result) => vibrate(result.result) })
  }, [mutate, scan.variables])

  // Solo con mocks y para capturas automáticas: `?code=EY-JP7K-Q9XD` valida ese
  // código al abrir la página (no se puede escribir en una captura headless).
  const [searchParams] = useSearchParams()
  const demoCode = env.useMocks ? searchParams.get('code') : null
  const demoRan = useRef(false)
  useEffect(() => {
    if (!demoCode || demoRan.current) return
    demoRan.current = true
    submit(formatCodeInput(demoCode), 'manual')
  }, [demoCode, submit])

  if (eventQuery.isError) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
        <ErrorState
          title="No pudimos abrir este evento"
          error={eventQuery.error}
          onRetry={() => void eventQuery.refetch()}
        />
        <ButtonLink to="/porteria" viewTransition variant="secondary" className="mt-4">
          Elegir otro evento
        </ButtonLink>
      </div>
    )
  }

  const cameraUsable = ['checking', 'starting', 'on', 'off'].includes(camera.status)

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-5 pb-12 sm:px-6 lg:pt-8">
      {eventQuery.data ? (
        <DoorEventHeader event={eventQuery.data} />
      ) : (
        <div aria-busy="true">
          <span className="sr-only">Cargando el evento</span>
          <Skeleton className="h-8 w-3/4 opacity-10" />
          <Skeleton className="mt-2 h-5 w-1/2 opacity-10" />
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:mt-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:grid-rows-[auto_1fr] lg:gap-x-10">
        <div className="lg:col-start-2 lg:row-start-1">
          {statsQuery.data ? (
            <CheckinCounter stats={statsQuery.data} />
          ) : statsQuery.isError ? (
            <ErrorState
              title="No pudimos cargar los ingresos"
              error={statsQuery.error}
              onRetry={() => void statsQuery.refetch()}
            />
          ) : (
            <Skeleton className="h-36 rounded-2xl opacity-10" />
          )}
        </div>

        <section
          aria-label="Registrar ingreso"
          className="flex flex-col gap-4 lg:col-start-1 lg:row-span-2 lg:row-start-1"
        >
          <CameraPanel
            status={camera.status}
            videoRef={camera.videoRef}
            regionRef={camera.regionRef}
            onStart={() => void camera.start()}
            onStop={camera.stop}
            className={cn(cameraUsable ? 'order-1' : 'order-2')}
          />
          <ManualCodeForm
            onSubmit={(code) => submit(code, 'manual')}
            pending={scan.isPending}
            inputRef={inputRef}
            className={cn(cameraUsable ? 'order-2' : 'order-1')}
          />
        </section>

        {statsQuery.data && (
          <RecentCheckins records={statsQuery.data.recent} className="lg:col-start-2 lg:row-start-2" />
        )}
      </div>

      <ScanResultLayer
        status={scan.status}
        code={scan.variables?.code}
        result={scan.data}
        error={scan.error}
        onClose={close}
        onRetry={retry}
      />
    </div>
  )
}
