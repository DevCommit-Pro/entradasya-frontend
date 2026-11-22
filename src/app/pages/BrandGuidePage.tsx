import { useLayoutEffect, useRef, useState } from 'react'
import { Logo } from '../../components/brand/Logo'

/*
 * Guía de estilo temporal: muestra los tokens de src/styles/theme.css.
 * Se reemplazará por la app real.
 */

const STEPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950']

const GROUPS: { title: string; note: string; tokens: string[] }[] = [
  { title: 'Primario', note: 'primary es el color exacto de la marca; la escala se deriva de él.', tokens: ['primary', ...STEPS.map((s) => `primary-${s}`)] },
  { title: 'Complementario', note: 'Para llamadas a la acción y acentos.', tokens: ['complement', ...STEPS.map((s) => `complement-${s}`)] },
  {
    title: 'Pasteles',
    note: 'Fondos suaves, etiquetas y estados seleccionados.',
    tokens: ['primary-pastel-100', 'primary-pastel-200', 'primary-pastel-300', 'complement-pastel-100', 'complement-pastel-200', 'complement-pastel-300'],
  },
  { title: 'Grises, blanco y negro', note: 'Con un toque del tono primario.', tokens: ['white', ...STEPS.map((s) => `gray-${s}`), 'black'] },
  {
    title: 'Estados',
    note: 'Mensajes de éxito, aviso, error e información.',
    tokens: ['success', 'success-soft', 'warning', 'warning-soft', 'danger', 'danger-soft', 'info', 'info-soft'],
  },
  {
    title: 'Alias semánticos',
    note: 'Úsalos en los componentes en lugar de los colores directos. on-* es el color del texto que va encima.',
    tokens: ['bg', 'surface', 'fg', 'fg-muted', 'line', 'link', 'accent', 'on-accent', 'primary', 'on-primary', 'focus'],
  },
]

const TYPE_SCALE: { token: string; px: number; font: 'display' | 'sans' }[] = [
  { token: '6xl', px: 72, font: 'display' },
  { token: '5xl', px: 60, font: 'display' },
  { token: '4xl', px: 48, font: 'display' },
  { token: '3xl', px: 36, font: 'display' },
  { token: '2xl', px: 24, font: 'display' },
  { token: 'xl', px: 21, font: 'sans' },
  { token: 'lg', px: 18, font: 'sans' },
  { token: 'base', px: 16, font: 'sans' },
  { token: 'sm', px: 14, font: 'sans' },
  { token: 'xs', px: 12, font: 'sans' },
]

/** Convierte cualquier color CSS calculado (oklch, rgb…) a hex usando un canvas. */
function toHex(color: string): string {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!ctx) return ''
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase()
}

function Swatch({ token }: { token: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [hex, setHex] = useState('')

  useLayoutEffect(() => {
    if (ref.current) setHex(toHex(getComputedStyle(ref.current).backgroundColor))
  }, [])

  return (
    <li className="min-w-0">
      <div
        ref={ref}
        className="h-16 rounded-lg border border-black/5"
        style={{ backgroundColor: `var(--color-${token})` }}
      />
      <p className="mt-2 text-sm leading-tight font-medium text-fg [overflow-wrap:anywhere]">{token}</p>
      <p className="text-xs text-fg-muted tabular-nums">{hex}</p>
    </li>
  )
}

export function BrandGuidePage() {
  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Logo className="h-10 w-auto sm:h-12" />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <section aria-labelledby="t-marca">
          <h1 id="t-marca" className="text-4xl text-primary sm:text-5xl">Guía de marca</h1>
          <p className="mt-3 max-w-[60ch] text-lg text-fg-muted">
            Colores, pasteles y tipografía viven en <code className="font-medium whitespace-nowrap text-fg">src/styles/theme.css</code>.
            Todos se derivan de <code className="font-medium whitespace-nowrap text-fg">--brand-primary</code> y{' '}
            <code className="font-medium whitespace-nowrap text-fg">--brand-complement</code>.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className="rounded-full bg-accent px-6 py-3 font-semibold text-on-accent transition-colors hover:bg-complement-500"
            >
              Comprar entradas
            </button>
            <button
              type="button"
              className="rounded-full bg-primary px-6 py-3 font-semibold text-on-primary transition-colors hover:bg-primary-700"
            >
              Ver eventos
            </button>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <figure className="flex min-h-40 items-center justify-center rounded-2xl border border-line bg-white p-8">
              <Logo className="w-full max-w-72" />
            </figure>
            <figure className="flex min-h-40 items-center justify-center rounded-2xl bg-primary p-8">
              <Logo variant="inverse" className="w-full max-w-72" />
            </figure>
            <figure className="flex min-h-40 items-center justify-center gap-8 rounded-2xl bg-gray-900 p-8">
              <Logo variant="white" className="w-full max-w-56" />
            </figure>
            <figure className="flex min-h-32 flex-wrap items-center justify-center gap-6 rounded-2xl bg-primary-pastel-100 p-6 md:col-span-3">
              <Logo iconOnly className="h-20 w-auto" />
              <Logo iconOnly className="h-12 w-auto" />
              <Logo iconOnly className="h-8 w-auto" />
              <img src="/favicon.svg" alt="Favicon" className="h-8 w-8" />
              <img src="/icon-192.png" alt="Ícono de la app" className="h-16 w-16" />
            </figure>
          </div>
        </section>

        {GROUPS.map((group) => (
          <section key={group.title} className="mt-16" aria-labelledby={`t-${group.title}`}>
            <h2 id={`t-${group.title}`} className="text-2xl">{group.title}</h2>
            <p className="mt-1 text-fg-muted">{group.note}</p>
            <ul className="mt-5 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-6 lg:grid-cols-12">
              {group.tokens.map((token) => (
                <Swatch key={token} token={token} />
              ))}
            </ul>
          </section>
        ))}

        <section className="mt-16" aria-labelledby="t-tipo">
          <h2 id="t-tipo" className="text-2xl">Tipografía</h2>
          <p className="mt-1 max-w-[60ch] text-fg-muted">
            Bricolage Grotesque para títulos (<code>font-display</code>) y Figtree para texto e interfaz (
            <code>font-sans</code>). Escala clásica de 12 a 72 px.
          </p>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {TYPE_SCALE.map(({ token, px, font }) => (
              <li key={token} className="flex items-baseline gap-4 py-3">
                <span className="w-24 shrink-0 text-sm text-fg-muted tabular-nums">
                  text-{token}, {px} px
                </span>
                <span
                  className={`min-w-0 truncate ${font === 'display' ? 'font-display font-extrabold tracking-tight' : 'font-sans'}`}
                  style={{ fontSize: `var(--text-${token})`, lineHeight: `var(--text-${token}--line-height)` }}
                >
                  {font === 'display' ? 'Tu próxima noche empieza aquí' : 'Elige tu asiento y paga en un minuto.'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  )
}
