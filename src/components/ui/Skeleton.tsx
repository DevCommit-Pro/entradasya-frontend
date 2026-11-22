import { cn } from '../../lib/cn'

interface SkeletonProps {
  className?: string
}

/** Bloque gris animado mientras carga el contenido. Dale tamaño con className. */
export function Skeleton({ className }: SkeletonProps) {
  return <div aria-hidden="true" className={cn('skeleton rounded-lg', className)} />
}
