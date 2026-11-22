import { Link } from 'react-router'

interface BackLinkProps {
  to: string
  children: string
}

/** Enlace "volver" sobre el título de una página. */
export function BackLink({ to, children }: BackLinkProps) {
  return (
    <Link
      to={to}
      viewTransition
      className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-fg-muted no-underline hover:text-primary-700"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
        <path d="M10 3.5 5.5 8 10 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {children}
    </Link>
  )
}
