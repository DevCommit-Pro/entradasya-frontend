import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface PageHeaderProps {
  title: string
  description?: ReactNode
  /** Botones a la derecha (en móvil bajan debajo del título). */
  actions?: ReactNode
  /** Enlace de regreso u otra navegación sobre el título. */
  back?: ReactNode
  className?: string
}

export function PageHeader({ title, description, actions, back, className }: PageHeaderProps) {
  return (
    <header className={cn('flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="flex min-w-0 flex-col gap-2">
        {back}
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {description && <div className="max-w-[60ch] text-lg text-fg-muted">{description}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </header>
  )
}
