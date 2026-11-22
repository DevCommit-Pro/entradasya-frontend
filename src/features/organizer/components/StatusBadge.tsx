import type { EventStatus } from '../../../api/types'
import { Badge } from '../../../components/ui/Badge'
import { eventStatusLabel } from '../../../lib/labels'
import { statusTone } from '../event-utils'

interface StatusBadgeProps {
  status: EventStatus
  className?: string
}

/** Estado del evento: publicado (verde), borrador (gris) o cancelado (rojo). */
export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <Badge tone={statusTone[status]} dot className={className}>
      {eventStatusLabel[status]}
    </Badge>
  )
}
