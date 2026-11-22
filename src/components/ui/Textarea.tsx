import type { Ref, TextareaHTMLAttributes } from 'react'
import { controlClasses } from './control-classes'

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean
  ref?: Ref<HTMLTextAreaElement>
}

export function Textarea({ invalid, className, rows = 4, ...rest }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      aria-invalid={invalid || undefined}
      className={controlClasses(invalid, `py-2.5 leading-relaxed ${className ?? ''}`)}
      {...rest}
    />
  )
}
