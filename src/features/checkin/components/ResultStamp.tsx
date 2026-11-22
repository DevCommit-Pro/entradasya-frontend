import { cn } from '../../../lib/cn'

interface ResultStampProps {
  allowed: boolean
  className?: string
}

/**
 * Sello de goma sobre la entrada: cae con `animate-stamp`, queda levemente
 * girado y lleva doble marco, como los sellos de tinta de una boletería.
 * La tinta es el color del estado; el texto mide 36 px o más (contraste AA
 * para texto grande sobre blanco).
 */
export function ResultStamp({ allowed, className }: ResultStampProps) {
  return (
    <p
      className={cn(
        'inline-block animate-stamp rounded-xl border-[5px] border-current p-1',
        allowed ? 'text-success' : 'text-danger',
        className,
      )}
    >
      <span className="block rounded-md border-2 border-current px-4 py-2 font-display text-3xl leading-[0.95] font-extrabold tracking-tight uppercase min-[380px]:text-4xl sm:text-5xl">
        Ingreso
        <br />
        {allowed ? 'permitido' : 'rechazado'}
      </span>
    </p>
  )
}
