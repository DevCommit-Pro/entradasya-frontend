import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'

interface AutoCloseButtonProps {
  /** Segundos hasta cerrar solo. */
  seconds: number
  onClose: () => void
  children: string
  /** Colores del botón y de la barra según el fondo en que está. */
  tone: 'dark' | 'light'
  className?: string
}

/**
 * Botón que se acciona solo al terminar la cuenta. Una barra interna se vacía
 * mientras corre el tiempo y debajo se lee cuántos segundos quedan.
 * Recibe el foco al aparecer, así Enter lo acciona de inmediato.
 */
export function AutoCloseButton({ seconds, onClose, children, tone, className }: AutoCloseButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  const [remaining, setRemaining] = useState(seconds)
  const [draining, setDraining] = useState(false)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    buttonRef.current?.focus({ preventScroll: true })
    const startedAt = Date.now()
    // Un cuadro después de montar, para que la barra anime desde llena.
    const frame = requestAnimationFrame(() => setDraining(true))
    const tick = window.setInterval(() => {
      setRemaining(Math.max(0, Math.ceil(seconds - (Date.now() - startedAt) / 1000)))
    }, 250)
    const done = window.setTimeout(() => onCloseRef.current(), seconds * 1000)
    return () => {
      cancelAnimationFrame(frame)
      window.clearInterval(tick)
      window.clearTimeout(done)
    }
  }, [seconds])

  return (
    <div className={className}>
      <button
        ref={buttonRef}
        type="button"
        onClick={onClose}
        className={cn(
          'relative flex h-16 w-full items-center justify-center overflow-hidden rounded-full text-xl font-semibold active:scale-[0.98]',
          tone === 'dark'
            ? 'bg-gray-950 text-white focus-visible:outline-gray-950'
            : 'bg-white text-gray-950 focus-visible:outline-white',
        )}
      >
        <span
          aria-hidden="true"
          className={cn('absolute inset-0 origin-left ease-linear', tone === 'dark' ? 'bg-white/25' : 'bg-gray-950/15')}
          style={{
            transform: draining ? 'scaleX(0)' : 'scaleX(1)',
            transitionProperty: 'transform',
            transitionDuration: draining ? `${seconds * 1000}ms` : '0ms',
          }}
        />
        <span className="relative">{children}</span>
      </button>
      <p aria-hidden="true" className="mt-2 text-center text-sm font-semibold tabular-nums">
        Se cierra solo en {remaining} s<span className="hidden sm:inline">. Enter o Esc lo cierran ya</span>.
      </p>
    </div>
  )
}
