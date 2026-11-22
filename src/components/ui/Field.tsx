import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface FieldProps {
  /** id del control; enlaza la etiqueta y los mensajes. */
  id: string
  label: string
  hint?: string
  error?: string
  className?: string
  children: ReactNode
}

/**
 * Etiqueta + control + ayuda o error. El control debe usar
 * `id={id}` y `aria-describedby={describedBy(id, hint, error)}`.
 */
export function Field({ id, label, hint, error, className, children }: FieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold text-fg">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="animate-fade text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-fg-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function describedBy(id: string, hint?: string, error?: string): string | undefined {
  if (error) return `${id}-error`
  if (hint) return `${id}-hint`
  return undefined
}
