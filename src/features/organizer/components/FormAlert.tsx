import type { Ref } from 'react'
import { errorMessage } from '../../../api/http'

interface FormAlertProps {
  error: unknown
  /** Para enfocarlo cuando el error pertenece a un bloque del formulario. */
  ref?: Ref<HTMLDivElement>
}

/** Error del servidor, tal cual lo envía, dentro del formulario de evento. */
export function FormAlert({ error, ref }: FormAlertProps) {
  return (
    <div ref={ref} role="alert" tabIndex={-1} className="flex scroll-mt-28 gap-3 rounded-xl bg-danger-soft p-4 text-gray-900">
      <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-danger">
        <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M10 6v5M10 14v.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <p>{errorMessage(error)}</p>
    </div>
  )
}
