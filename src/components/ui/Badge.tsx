import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export type BadgeTone = 'neutral' | 'brand' | 'accent' | 'success' | 'warning' | 'danger' | 'info'

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-gray-100 text-gray-700',
  brand: 'bg-primary-pastel-100 text-primary-800',
  accent: 'bg-complement-pastel-100 text-complement-800',
  success: 'bg-success-soft text-gray-900',
  warning: 'bg-warning-soft text-gray-900',
  danger: 'bg-danger-soft text-gray-900',
  info: 'bg-info-soft text-gray-900',
}

const dots: Record<BadgeTone, string> = {
  neutral: 'bg-gray-400',
  brand: 'bg-primary-500',
  accent: 'bg-complement-600',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
}

interface BadgeProps {
  tone?: BadgeTone
  /** Punto de color delante del texto (útil para estados). */
  dot?: boolean
  className?: string
  children: ReactNode
}

export function Badge({ tone = 'neutral', dot = false, className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-medium whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {dot && <span aria-hidden="true" className={cn('size-1.5 rounded-full', dots[tone])} />}
      {children}
    </span>
  )
}
