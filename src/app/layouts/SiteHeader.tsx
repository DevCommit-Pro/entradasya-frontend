import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { Logo } from '../../components/brand/Logo'
import { buttonClasses } from '../../components/ui/button-classes'
import { cn } from '../../lib/cn'
import { useSession } from '../../session/useSession'
import { navItemsFor } from './nav-items'
import { UserMenu } from './UserMenu'

const linkClasses = ({ isActive }: { isActive: boolean }) =>
  cn(
    'relative rounded-full px-3.5 py-2 text-[0.9375rem] font-semibold no-underline transition-colors',
    isActive ? 'bg-primary-pastel-100 text-primary-800' : 'text-fg-muted hover:bg-gray-50 hover:text-fg',
  )

export function SiteHeader() {
  const { user } = useSession()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const items = navItemsFor(user?.role ?? null)

  useEffect(() => setMenuOpen(false), [location.pathname])

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link to="/" viewTransition aria-label="EntradasYA!, ir a la cartelera" className="shrink-0">
          <Logo className="h-8 w-auto sm:h-9" title="" />
        </Link>

        <nav aria-label="Principal" className="ml-4 hidden items-center gap-1 md:flex">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} viewTransition className={linkClasses}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <UserMenu />
          ) : (
            <>
              <Link
                to="/ingresar"
                viewTransition
                className="hidden rounded-full px-4 py-2 font-semibold text-primary-700 no-underline hover:bg-primary-50 sm:inline-flex"
              >
                Ingresar
              </Link>
              <Link to="/registro" viewTransition className={buttonClasses('brand', 'sm', 'whitespace-nowrap')}>
                Crear cuenta
              </Link>
            </>
          )}
          <button
            type="button"
            className="-mr-2 rounded-full p-2 text-fg md:hidden"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
              {menuOpen ? (
                <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav aria-label="Principal" className="animate-fade border-t border-line bg-white px-4 py-3 md:hidden">
          <ul className="flex flex-col gap-1">
            {items.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} viewTransition className={(s) => cn(linkClasses(s), 'block')}>
                  {item.label}
                </NavLink>
              </li>
            ))}
            {!user && (
              <li>
                <NavLink to="/ingresar" viewTransition className={(s) => cn(linkClasses(s), 'block')}>
                  Ingresar
                </NavLink>
              </li>
            )}
          </ul>
        </nav>
      )}
    </header>
  )
}
