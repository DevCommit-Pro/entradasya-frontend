import { cn } from '../../lib/cn'

export type ButtonVariant = 'primary' | 'brand' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold no-underline transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 select-none'

const variants: Record<ButtonVariant, string> = {
  /** Acción principal de la pantalla (una sola). */
  primary: 'bg-accent text-on-accent hover:bg-complement-500 hover:text-on-accent',
  /** Acción de marca o secundaria fuerte. */
  brand: 'bg-primary text-on-primary hover:bg-primary-700 hover:text-on-primary',
  secondary: 'border border-line bg-white text-fg hover:border-primary-300 hover:bg-primary-50 hover:text-fg',
  ghost: 'text-primary-700 hover:bg-primary-50 hover:text-primary-800',
  danger: 'bg-danger text-white hover:bg-danger/90 hover:text-white',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-5 text-base',
  lg: 'h-13 px-7 text-lg',
}

export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string): string {
  return cn(base, variants[variant], sizes[size], className)
}
