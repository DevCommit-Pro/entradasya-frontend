import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface EmptyStateProps {
  title: string
  description?: string
  /** Acción que invita a seguir (por ejemplo, un ButtonLink a la cartelera). */
  action?: ReactNode
  /** Ilustración o ícono opcional. */
  icon?: ReactNode
  className?: string
}

export function EmptyState({ title, description, action, icon, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-2xl border border-dashed border-gray-300 bg-surface px-6 py-12 text-center',
        className,
      )}
    >
      {icon && <div className="text-primary-400">{icon}</div>}
      <h3 className="text-xl">{title}</h3>
      {description && <p className="max-w-[48ch] text-fg-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
