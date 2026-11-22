import type { ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import { EventIcon } from './EventIcon'

interface PurchaseNoticeProps {
  tone: 'danger' | 'info'
  title: string
  children: ReactNode
  /** Enlace o botón para seguir (por ejemplo, volver a la cartelera). */
  action?: ReactNode
}

/** Explica por qué no se puede comprar este evento y qué hacer en su lugar. */
export function PurchaseNotice({ tone, title, children, action }: PurchaseNoticeProps) {
  return (
    <div
      className={cn('flex gap-3 rounded-xl p-4', tone === 'danger' ? 'bg-danger-soft' : 'bg-white ring-1 ring-line')}
    >
      <EventIcon name="info" className={cn('mt-0.5', tone === 'danger' ? 'text-danger' : 'text-primary-600')} />
      <div className="flex flex-col items-start gap-1.5">
        <p className="font-semibold text-gray-950">{title}</p>
        <p className="text-sm text-gray-800">{children}</p>
        {action && <div className="mt-1.5">{action}</div>}
      </div>
    </div>
  )
}
