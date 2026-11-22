import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface StatProps {
  label: string
  value: ReactNode
  /** Contexto del número: "de 3.750 disponibles", "+12 hoy"… */
  hint?: ReactNode
  className?: string
}

/** Cifra destacada con su etiqueta. */
export function Stat({ label, value, hint, className }: StatProps) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <dt className="text-sm text-fg-muted">{label}</dt>
      <dd className="font-display text-3xl font-extrabold tracking-tight text-fg tabular-nums">{value}</dd>
      {hint && <dd className="text-sm text-fg-muted">{hint}</dd>}
    </div>
  )
}
