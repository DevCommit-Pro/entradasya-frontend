import type { Sector } from '../../../api/types'
import { Button } from '../../../components/ui/Button'
import { formatMoney } from '../../../lib/format'

interface MobilePayBarProps {
  sector: Sector | undefined
  quantity: number
  formId: string
  busy: boolean
}

/** Total y botón "Pagar" pegados al borde inferior en pantallas angostas. */
export function MobilePayBar({ sector, quantity, formId, busy }: MobilePayBarProps) {
  const total = sector ? sector.price * quantity : 0

  return (
    <div className="sticky bottom-0 z-20 -mx-4 border-t border-line bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:-mx-6 sm:px-6 lg:hidden">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm text-fg-muted">{sector ? `${sector.name} × ${quantity}` : 'Elige un sector'}</span>
          <span className="font-display text-2xl font-extrabold tracking-tight text-primary tabular-nums">{formatMoney(total)}</span>
        </div>
        <Button type="submit" form={formId} size="lg" className="shrink-0 px-6" disabled={!sector || busy}>
          Pagar {formatMoney(total)}
        </Button>
      </div>
    </div>
  )
}
