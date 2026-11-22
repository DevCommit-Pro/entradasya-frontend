import { ButtonLink } from '../../../components/ui/ButtonLink'
import { EmptyState } from '../../../components/ui/EmptyState'

interface CheckoutUnavailableProps {
  title: string
  description: string
}

/** El evento no se puede comprar (no existe, no está publicado, ya pasó o está agotado). */
export function CheckoutUnavailable({ title, description }: CheckoutUnavailableProps) {
  return (
    <section className="mx-auto max-w-2xl py-12 sm:py-16">
      <EmptyState
        title={title}
        description={description}
        icon={
          <svg viewBox="0 0 48 32" aria-hidden="true" className="h-10 w-15">
            <path
              d="M4 4h40v8a4 4 0 0 0 0 8v8H4v-8a4 4 0 0 0 0-8Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M18 11l12 10M30 11 18 21" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        }
        action={
          <ButtonLink to="/" viewTransition variant="brand">
            Ver la cartelera
          </ButtonLink>
        }
      />
    </section>
  )
}
