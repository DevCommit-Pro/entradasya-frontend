import { errorMessage } from '../../api/http'
import { cn } from '../../lib/cn'
import { Button } from './Button'

interface ErrorStateProps {
  error: unknown
  /** Reintenta la carga (por ejemplo, `refetch` de React Query). */
  onRetry?: () => void
  title?: string
  className?: string
}

export function ErrorState({ error, onRetry, title = 'No pudimos cargar esta información', className }: ErrorStateProps) {
  return (
    <div role="alert" className={cn('flex flex-col items-start gap-3 rounded-2xl bg-danger-soft p-6', className)}>
      <h3 className="text-xl text-gray-950">{title}</h3>
      <p className="text-gray-800">{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Intentar de nuevo
        </Button>
      )}
    </div>
  )
}
