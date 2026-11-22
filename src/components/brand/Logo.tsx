import { useId } from 'react'
import { LOGO } from './logo-paths'

type Variant = 'color' | 'inverse' | 'white'

interface LogoProps {
  /** color: sobre fondos claros · inverse: sobre fondos oscuros o primario · white: monocromo */
  variant?: Variant
  /** Solo el isotipo (ticket), sin el texto */
  iconOnly?: boolean
  className?: string
  /** Texto accesible. Pasa '' si el logo es decorativo (por ejemplo, junto a un texto visible). */
  title?: string
}

/**
 * Logo de EntradasYA! en SVG en línea.
 * Usa las variables de theme.css, así que cambia de color junto con el tema.
 * La geometría viene de logo-paths.ts (generado con `npm run brand`).
 */
export function Logo({ variant = 'color', iconOnly = false, className, title = 'EntradasYA!' }: LogoProps) {
  const maskId = useId()
  const box = iconOnly ? LOGO.box.icon : LOGO.box.full
  const viewBox = iconOnly ? LOGO.viewBox.icon : LOGO.viewBox.full

  const ticketFill = variant === 'color' ? 'var(--color-primary)' : 'var(--color-white)'
  const accent = variant === 'white' ? 'var(--color-white)' : 'var(--color-complement)'
  const hollowStar = variant !== 'color'
  const decorative = title === ''

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      className={className}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
    >
      {!decorative && <title>{title}</title>}
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x={box.x} y={box.y} width={box.w} height={box.h}>
          <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="#fff" />
          <path d={LOGO.swoosh} fill="#000" stroke="#000" strokeWidth={LOGO.gap * 2} strokeLinejoin="round" />
          {hollowStar && (
            <path d={LOGO.star} fill="#000" stroke="#000" strokeWidth={LOGO.starStroke} strokeLinejoin="round" />
          )}
        </mask>
      </defs>

      <path d={LOGO.ticket} fill={ticketFill} mask={`url(#${CSS.escape(maskId)})`} />
      {!hollowStar && (
        <path
          d={LOGO.star}
          fill="var(--color-white)"
          stroke="var(--color-white)"
          strokeWidth={LOGO.starStroke}
          strokeLinejoin="round"
        />
      )}
      <path d={LOGO.swoosh} fill={accent} />
      <path d={LOGO.sparks} fill="none" stroke={accent} strokeWidth={LOGO.sparkStroke} strokeLinecap="round" />

      {!iconOnly && (
        <>
          <path d={LOGO.entradas} fill={variant === 'color' ? 'var(--color-primary)' : 'var(--color-white)'} />
          <path d={LOGO.ya} fill={accent} />
        </>
      )}
    </svg>
  )
}
