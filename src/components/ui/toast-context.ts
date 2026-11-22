import { createContext } from 'react'

export type ToastTone = 'success' | 'error' | 'info'

export interface ToastOptions {
  title: string
  description?: string
  tone?: ToastTone
}

export interface ToastValue {
  show: (toast: ToastOptions) => void
}

export const ToastContext = createContext<ToastValue | null>(null)
