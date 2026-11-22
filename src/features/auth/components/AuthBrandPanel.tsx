import { Logo } from '../../../components/brand/Logo'
import { cn } from '../../../lib/cn'

interface AuthBrandPanelProps {
  className?: string
}

/** Patrón fijo de 11×11 módulos que evoca un QR (decorativo: no es un código real). */
const QR_SIZE = 11
const QR_CELLS = Array.from({ length: QR_SIZE * QR_SIZE }, (_, i) => {
  const x = i % QR_SIZE
  const y = Math.floor(i / QR_SIZE)
  const inFinder = (fx: number, fy: number) => x >= fx && x < fx + 3 && y >= fy && y < fy + 3
  if (inFinder(0, 0) || inFinder(8, 0) || inFinder(0, 8)) return true
  return ((x * 7 + y * 13 + x * y) % 5) < 2
}).flatMap((on, i) => (on ? [{ x: i % QR_SIZE, y: Math.floor(i / QR_SIZE) }] : []))

/** Panel de marca de las pantallas de ingreso: dos entradas apiladas sobre el azul. */
export function AuthBrandPanel({ className }: AuthBrandPanelProps) {
  return (
    <aside
      aria-label="EntradasYA!"
      className={cn('relative isolate flex-col justify-between gap-10 overflow-hidden rounded-2xl bg-primary p-10 text-on-primary', className)}
    >
      <Logo variant="inverse" className="h-10 w-auto self-start" />

      <div aria-hidden="true" className="relative mx-auto h-72 w-full max-w-sm">
        <div className="absolute inset-x-6 top-2 h-56 rotate-6 rounded-2xl bg-complement-400 ticket-notches" />
        <div className="absolute inset-x-0 top-6 flex h-56 -rotate-3 flex-col rounded-2xl bg-white text-primary-950 ticket-notches">
          <div className="flex flex-1 items-start justify-between gap-4 px-8 pt-7">
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-fg-muted">Entrada general</span>
              <span className="font-display text-3xl leading-none font-extrabold tracking-tight">Admite 1</span>
            </div>
            <Logo variant="color" iconOnly title="" className="h-9 w-auto" />
          </div>
          <div className="perforation mx-5" />
          <div className="flex items-center gap-5 px-8 py-5">
            <svg viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`} className="size-16 shrink-0 text-primary-950" shapeRendering="crispEdges">
              {QR_CELLS.map((c) => (
                <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width="1" height="1" fill="currentColor" />
              ))}
            </svg>
            <span className="font-display text-lg font-bold tracking-wide text-primary-800">EY-YA26-0001</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="font-display text-3xl leading-tight font-extrabold text-white">Una entrada, un QR, un ingreso.</p>
        <p className="max-w-[44ch] text-primary-100">
          Compra en minutos, recibe tus entradas en el correo y muéstralas desde el celular en la puerta.
        </p>
      </div>
    </aside>
  )
}
