import { cn } from '../../../lib/cn'

const paths = {
  camera: (
    <>
      <path d="M14.5 4h-5L7.5 6.5H4a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8.5a2 2 0 0 0-2-2h-3.5z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  'camera-off': (
    <>
      <path d="M2 2l20 20" />
      <path d="M9.5 4h5L16.5 6.5H20a2 2 0 0 1 2 2v9.3M16 16.5A4 4 0 0 1 9.6 10.5M7.5 6.5H4a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h14" />
    </>
  ),
  chevron: <path d="M9 5l7 7-7 7" />,
  'no-signal': (
    <>
      <path d="M2 2l20 20" />
      <path d="M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.8M19 13a10 10 0 0 0-2.3-1.6M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8A15 15 0 0 0 10.7 5" />
      <path d="M12 20h.01" />
    </>
  ),
} as const

export type DoorIconName = keyof typeof paths

interface DoorIconProps {
  name: DoorIconName
  className?: string
}

/** Íconos de trazo de la portería. Decorativos: el texto de al lado da el significado. */
export function DoorIcon({ name, className }: DoorIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('size-6 shrink-0', className)}
    >
      {paths[name]}
    </svg>
  )
}
