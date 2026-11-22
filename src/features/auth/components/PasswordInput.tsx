import { useState, type InputHTMLAttributes, type Ref } from 'react'
import { Input } from '../../../components/ui/Input'

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string
  invalid?: boolean
  ref?: Ref<HTMLInputElement>
}

/** Campo de contraseña con botón para mostrarla u ocultarla. */
export function PasswordInput({ id, invalid, className, ...rest }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <Input id={id} type={visible ? 'text' : 'password'} invalid={invalid} className={`pr-24 ${className ?? ''}`} {...rest} />
      <button
        type="button"
        aria-controls={id}
        aria-pressed={visible}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        onClick={() => setVisible((v) => !v)}
        className="absolute top-1/2 right-1.5 h-8 -translate-y-1/2 rounded-md px-3 text-sm font-semibold text-primary-700 hover:bg-primary-50"
      >
        {visible ? 'Ocultar' : 'Mostrar'}
      </button>
    </div>
  )
}
