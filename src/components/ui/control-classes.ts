import { cn } from '../../lib/cn'

/** Estilo común de inputs, selects y textareas. */
export function controlClasses(invalid?: boolean, className?: string): string {
  return cn(
    'w-full rounded-lg border bg-white px-3.5 text-base text-fg placeholder:text-gray-400',
    'transition-[border-color,box-shadow] duration-150',
    'focus-visible:border-primary-500 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary-pastel-200',
    'disabled:bg-gray-50 disabled:text-fg-muted',
    invalid ? 'border-danger' : 'border-gray-300 hover:border-gray-400',
    className,
  )
}
