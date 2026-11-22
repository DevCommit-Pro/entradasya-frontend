import { useContext } from 'react'
import { ToastContext, type ToastValue } from './toast-context'

export function useToast(): ToastValue {
  const value = useContext(ToastContext)
  if (!value) throw new Error('useToast debe usarse dentro de <ToastProvider>')
  return value
}
