import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { Dialog } from '../../../components/ui/Dialog'

interface StartOverButtonProps {
  /** Descarta el intento actual; la próxima compra usará otra clave. */
  onConfirm: () => void
}

/**
 * Salida explícita de un intento incierto o en conflicto. Pide confirmación,
 * porque una compra nueva podría sumarse a la anterior si esa sí se registró.
 */
export function StartOverButton({ onConfirm }: StartOverButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button variant="ghost" size="lg" onClick={() => setOpen(true)}>
        Empezar una compra nueva
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="¿Empezar una compra nueva?"
        description="Si la compra anterior se registró, esta sería una segunda compra con su propio cobro. Antes revisa Mis compras: si la anterior aparece ahí, no hace falta comprar otra vez."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cerrar
            </Button>
            <ButtonLink to="/mis-compras" viewTransition variant="secondary">
              Revisar Mis compras
            </ButtonLink>
            <Button
              variant="brand"
              onClick={() => {
                setOpen(false)
                onConfirm()
              }}
            >
              Empezar una compra nueva
            </Button>
          </>
        }
      />
    </>
  )
}
