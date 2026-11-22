import { cn } from '../../lib/cn'

export type StepState = 'pending' | 'active' | 'done' | 'error'

export interface Step {
  label: string
  state: StepState
}

interface StepperProps {
  steps: Step[]
  className?: string
  /** Etiqueta para lectores de pantalla. */
  label?: string
}

/** Progreso de un proceso por pasos (por ejemplo, la compra). Los pasos son una secuencia real. */
export function Stepper({ steps, className, label = 'Progreso' }: StepperProps) {
  return (
    <ol aria-label={label} className={cn('flex flex-col gap-0', className)}>
      {steps.map((step, i) => (
        <li key={step.label} className="relative flex gap-4 pb-6 last:pb-0">
          {i < steps.length - 1 && (
            <span
              aria-hidden="true"
              className={cn(
                'absolute top-8 left-[15px] h-[calc(100%-2rem)] w-0.5 origin-top transition-colors duration-500',
                step.state === 'done' ? 'bg-complement-500' : 'bg-gray-200',
              )}
            />
          )}
          <span
            aria-hidden="true"
            className={cn(
              'relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold transition-all duration-300',
              step.state === 'pending' && 'border-gray-200 bg-white text-gray-400',
              step.state === 'active' && 'border-complement-500 bg-white text-complement-700',
              step.state === 'done' && 'animate-pop border-complement-500 bg-complement-500 text-on-accent',
              step.state === 'error' && 'animate-pop border-danger bg-danger text-white',
            )}
          >
            {step.state === 'done' ? (
              <svg viewBox="0 0 16 16" className="size-4">
                <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : step.state === 'error' ? (
              <svg viewBox="0 0 16 16" className="size-4">
                <path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            ) : step.state === 'active' ? (
              <span className="size-2.5 animate-pulse rounded-full bg-complement-500" />
            ) : (
              i + 1
            )}
          </span>
          <span
            className={cn(
              'pt-1 transition-colors duration-300',
              step.state === 'pending' ? 'text-fg-muted' : 'font-semibold text-fg',
              step.state === 'error' && 'text-danger',
            )}
          >
            {step.label}
            {step.state === 'active' && <span className="sr-only"> (en curso)</span>}
          </span>
        </li>
      ))}
    </ol>
  )
}
