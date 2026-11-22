import type { EventItem } from '../../../api/types'
import { Button } from '../../../components/ui/Button'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { EmptyState } from '../../../components/ui/EmptyState'

interface BillboardEmptyProps {
  hasFilters: boolean
  featured: EventItem | undefined
  onClear: () => void
  onRetry: () => void
}

/** Cartelera sin resultados: con filtros invita a quitarlos; sin filtros, a volver más tarde. */
export function BillboardEmpty({ hasFilters, featured, onClear, onRetry }: BillboardEmptyProps) {
  if (hasFilters) {
    return (
      <EmptyState
        title="Ningún evento coincide con tu búsqueda"
        description="Prueba con otra palabra, otra categoría u otra ciudad, o quita los filtros para ver toda la cartelera."
        action={
          <Button variant="secondary" onClick={onClear}>
            Quitar filtros
          </Button>
        }
      />
    )
  }
  if (featured) {
    return (
      <EmptyState
        title="Por ahora, el destacado es el único evento a la venta"
        description="Pronto se publicarán más fechas. Mientras tanto, asegura tu lugar en el evento de arriba."
        action={
          <ButtonLink to={`/eventos/${featured.id}`} viewTransition variant="secondary">
            Ver el evento destacado
          </ButtonLink>
        }
      />
    )
  }
  return (
    <EmptyState
      title="Todavía no hay eventos a la venta"
      description="Los organizadores están preparando nuevas fechas. Vuelve a cargar la cartelera en unos minutos."
      action={
        <Button variant="secondary" onClick={onRetry}>
          Actualizar la cartelera
        </Button>
      }
    />
  )
}
