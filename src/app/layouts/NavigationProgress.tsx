import { useNavigation } from 'react-router'
import { cn } from '../../lib/cn'

/** Barra fina arriba de la pantalla mientras carga la siguiente ruta. */
export function NavigationProgress() {
  const navigation = useNavigation()
  const loading = navigation.state !== 'idle'
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-complement-500 transition-transform duration-500 ease-out',
        loading ? 'scale-x-75' : 'scale-x-0 opacity-0 duration-200',
      )}
    />
  )
}
