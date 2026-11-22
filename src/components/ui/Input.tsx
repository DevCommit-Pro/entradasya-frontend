import type { InputHTMLAttributes, Ref } from 'react'
import { controlClasses } from './control-classes'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
  ref?: Ref<HTMLInputElement>
}

export function Input({ invalid, className, ...rest }: InputProps) {
  return <input aria-invalid={invalid || undefined} className={controlClasses(invalid, `h-11 ${className ?? ''}`)} {...rest} />
}
