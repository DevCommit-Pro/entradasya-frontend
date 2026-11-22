import type { RefObject } from 'react'
import { Spinner } from '../../../components/ui/Spinner'
import { cn } from '../../../lib/cn'
import type { CameraStatus } from '../hooks/useQrScanner'
import { DoorIcon } from './DoorIcon'

interface CameraPanelProps {
  status: CameraStatus
  videoRef: RefObject<HTMLVideoElement | null>
  /** Marco que qr-scanner coloca sobre la zona donde busca el QR. */
  regionRef: RefObject<HTMLDivElement | null>
  onStart: () => void
  onStop: () => void
  className?: string
}

const unavailable: Partial<Record<CameraStatus, { title: string; text: string; retry: boolean }>> = {
  unsupported: {
    title: 'Este navegador no permite usar la cámara',
    text: 'Escribe el código de cada entrada. Para escanear el QR, abre la portería en Chrome o Safari desde una dirección segura (https).',
    retry: false,
  },
  'no-camera': {
    title: 'No encontramos una cámara',
    text: 'Escribe el código impreso debajo del QR. Si estás en un celular, cierra las apps que usen la cámara y vuelve a intentarlo.',
    retry: true,
  },
  denied: {
    title: 'La cámara está bloqueada',
    text: 'Permite el acceso a la cámara desde el candado junto a la dirección del navegador y vuelve a intentarlo. Mientras tanto, escribe el código.',
    retry: true,
  },
  error: {
    title: 'No pudimos abrir la cámara',
    text: 'Cierra las apps que la estén usando y vuelve a intentarlo. Mientras tanto, escribe el código.',
    retry: true,
  },
}

const cameraToggle =
  'inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold focus-visible:outline-accent'

/**
 * Vista de la cámara con el marco de escaneo. Si no hay cámara (o no hay
 * permiso), explica por qué y deja la entrada manual como camino principal.
 * El `<video>` siempre está montado: qr-scanner lo necesita para arrancar.
 */
export function CameraPanel({ status, videoRef, regionRef, onStart, onStop, className }: CameraPanelProps) {
  const notice = unavailable[status]

  return (
    <div className={className}>
      {notice && (
        <div className="flex gap-3 rounded-2xl border border-white/15 p-4">
          <DoorIcon name="camera-off" className="mt-0.5 text-primary-300" />
          <div className="min-w-0">
            <h3 className="text-lg">{notice.title}</h3>
            <p className="mt-1 text-sm text-primary-100">{notice.text}</p>
            {notice.retry && (
              <button
                type="button"
                onClick={onStart}
                className={cn(cameraToggle, '-ml-4 mt-1 text-white hover:bg-white/10')}
              >
                <DoorIcon name="camera" className="size-5" />
                Intentar con la cámara
              </button>
            )}
          </div>
        </div>
      )}

      <div
        className={cn(
          'relative aspect-square overflow-hidden rounded-2xl bg-black sm:aspect-[4/3] lg:aspect-square xl:aspect-[4/3]',
          notice && 'hidden',
        )}
      >
        <video
          ref={videoRef}
          muted
          playsInline
          aria-label="Vista de la cámara para leer el QR"
          className={cn('size-full object-cover', status !== 'on' && 'invisible')}
        />

        {/* Marco de escaneo: qr-scanner lo ubica y lo dimensiona; el borde exterior oscurece el resto.
            El contenedor lo oculta mientras la cámara no transmite (la librería maneja su `display`). */}
        <div aria-hidden="true" className={cn(status !== 'on' && 'invisible')}>
          <div ref={regionRef} className="rounded-xl outline-[100vmax] outline-black/45 outline-solid">
            <span className="absolute -top-1 -left-1 size-10 rounded-tl-xl border-t-4 border-l-4 border-white" />
            <span className="absolute -top-1 -right-1 size-10 rounded-tr-xl border-t-4 border-r-4 border-white" />
            <span className="absolute -bottom-1 -left-1 size-10 rounded-bl-xl border-b-4 border-l-4 border-white" />
            <span className="absolute -right-1 -bottom-1 size-10 rounded-br-xl border-r-4 border-b-4 border-white" />
          </div>
        </div>

        {status !== 'on' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
            {status === 'off' ? (
              <>
                <DoorIcon name="camera-off" className="size-10 text-primary-300" />
                <p className="text-primary-100">La cámara está apagada.</p>
                <button
                  type="button"
                  onClick={onStart}
                  className={cn(cameraToggle, 'bg-white text-gray-950 hover:bg-primary-50')}
                >
                  <DoorIcon name="camera" className="size-5" />
                  Encender cámara
                </button>
              </>
            ) : (
              <>
                <Spinner className="size-8 text-white" label="Abriendo la cámara" />
                <p className="text-primary-100">Abriendo la cámara…</p>
              </>
            )}
          </div>
        )}

        {status === 'on' && (
          <>
            <p className="absolute inset-x-0 top-3 text-center">
              <span className="inline-block rounded-full bg-black/70 px-3 py-1 text-sm font-semibold text-white">
                Apunta al QR de la entrada
              </span>
            </p>
            <button
              type="button"
              onClick={onStop}
              className={cn(cameraToggle, 'absolute right-3 bottom-3 bg-black/60 text-white hover:bg-black/80')}
            >
              <DoorIcon name="camera-off" className="size-5" />
              Apagar cámara
            </button>
          </>
        )}
      </div>
    </div>
  )
}
