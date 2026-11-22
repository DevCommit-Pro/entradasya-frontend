import { Link } from 'react-router'
import { Logo } from '../../components/brand/Logo'

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="flex max-w-xs flex-col gap-3">
          <Logo className="h-7 w-auto self-start" title="EntradasYA!" />
          <p className="text-sm text-fg-muted">
            Entradas para conciertos, partidos, teatro, ferias y charlas en toda Bolivia. Tu entrada llega al correo con un QR
            de un solo uso.
          </p>
        </div>
        <nav aria-label="Pie de página" className="flex gap-10 text-sm">
          <ul className="flex flex-col gap-2">
            <li>
              <Link to="/" className="text-fg-muted no-underline hover:text-primary-700">
                Cartelera
              </Link>
            </li>
            <li>
              <Link to="/mis-entradas" className="text-fg-muted no-underline hover:text-primary-700">
                Mis entradas
              </Link>
            </li>
          </ul>
          <ul className="flex flex-col gap-2">
            <li>
              <Link to="/registro" className="text-fg-muted no-underline hover:text-primary-700">
                Vender entradas
              </Link>
            </li>
            <li>
              <Link to="/ingresar" className="text-fg-muted no-underline hover:text-primary-700">
                Ingresar
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <p className="border-t border-line py-4 text-center text-xs text-fg-muted">EntradasYA! por DevCommit</p>
    </footer>
  )
}
