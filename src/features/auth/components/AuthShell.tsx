import type { ReactNode } from 'react'
import { AuthBrandPanel } from './AuthBrandPanel'

interface AuthShellProps {
  title: string
  description: ReactNode
  children: ReactNode
}

/** Dos columnas en escritorio (marca y formulario) y una sola en móvil. */
export function AuthShell({ title, description, children }: AuthShellProps) {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-2 lg:gap-16">
      <title>{`${title} | EntradasYA!`}</title>
      <AuthBrandPanel className="hidden lg:flex" />
      <div className="mx-auto flex w-full max-w-md flex-col justify-center gap-8 lg:mx-0 lg:py-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-4xl text-primary-950">{title}</h1>
          <p className="text-lg text-fg-muted">{description}</p>
        </header>
        {children}
      </div>
    </div>
  )
}
