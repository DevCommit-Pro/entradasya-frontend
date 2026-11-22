interface StepLegendProps {
  /** Posición del paso en la compra (es una secuencia real). */
  number: number
  children: string
}

/** Título de un paso del formulario de compra. */
export function StepLegend({ number, children }: StepLegendProps) {
  return (
    <legend className="mb-4 flex items-center gap-3 font-display text-xl font-extrabold tracking-tight text-fg">
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-pastel-100 font-sans text-sm font-bold text-primary-800"
      >
        {number}
      </span>
      {children}
    </legend>
  )
}
