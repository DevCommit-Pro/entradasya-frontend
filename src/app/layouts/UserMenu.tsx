import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { cn } from '../../lib/cn'
import { roleLabel } from '../../lib/labels'
import { useSession } from '../../session/useSession'

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
}

/** Avatar con nombre, rol y "Salir". */
export function UserMenu() {
  const { user, signOut } = useSession()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!user) return null

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-full py-1 pr-3 pl-1 hover:bg-primary-50"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary">
          {initials(user.name)}
        </span>
        <span className="hidden max-w-[10rem] truncate text-sm font-semibold text-fg md:inline">{user.name.split(' ')[0]}</span>
      </button>
      <div
        role="menu"
        className={cn(
          'absolute right-0 z-40 mt-2 w-60 origin-top-right rounded-xl border border-line bg-white p-2 shadow-xl',
          open ? 'animate-pop' : 'hidden',
        )}
      >
        <div className="px-3 py-2">
          <p className="truncate font-semibold text-fg">{user.name}</p>
          <p className="truncate text-sm text-fg-muted">{user.email}</p>
          <p className="mt-1 text-sm text-primary-700">{roleLabel[user.role]}</p>
        </div>
        <div className="my-1 h-px bg-line" />
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setOpen(false)
            signOut()
            navigate('/', { viewTransition: true })
          }}
          className="w-full rounded-lg px-3 py-2 text-left font-medium text-fg hover:bg-gray-50"
        >
          Salir
        </button>
      </div>
    </div>
  )
}
