import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  /** Botones al pie (por ejemplo, Cancelar y la acción). */
  footer?: ReactNode
  className?: string
}

/** Diálogo modal accesible basado en <dialog> nativo (foco atrapado y Escape incluidos). */
export function Dialog({ open, onClose, title, description, children, footer, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
      aria-labelledby="dialog-title"
      className={cn(
        'm-auto w-[min(92vw,30rem)] rounded-2xl bg-white p-0 text-fg shadow-2xl backdrop:bg-primary-950/50 open:animate-pop',
        className,
      )}
    >
      <div className="flex flex-col gap-4 p-6">
        <div className="flex flex-col gap-1.5">
          <h2 id="dialog-title" className="text-2xl">
            {title}
          </h2>
          {description && <p className="text-fg-muted">{description}</p>}
        </div>
        {children}
        {footer && <div className="mt-2 flex flex-wrap justify-end gap-3">{footer}</div>}
      </div>
    </dialog>
  )
}
