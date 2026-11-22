import { zodResolver } from '@hookform/resolvers/zod'
import type { Ref } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '../../../components/ui/Button'
import { cn } from '../../../lib/cn'
import { formatCodeInput } from '../scan-code'
import { manualCodeSchema, type ManualCodeValues } from '../schemas'

interface ManualCodeFormProps {
  onSubmit: (code: string) => void
  /** Hay un código validándose: el botón muestra el progreso. */
  pending: boolean
  /** Para devolver el foco al campo después de ver el resultado. */
  inputRef?: Ref<HTMLInputElement>
  className?: string
}

const FIELD_ID = 'ticket-code'

/** Registrar un ingreso escribiendo el código impreso en la entrada. */
export function ManualCodeForm({ onSubmit, pending, inputRef, className }: ManualCodeFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ManualCodeValues>({
    resolver: zodResolver(manualCodeSchema),
    defaultValues: { code: '' },
  })
  const { ref: fieldRef, onChange, ...field } = register('code')
  const error = errors.code?.message

  const setRefs = (node: HTMLInputElement | null) => {
    fieldRef(node)
    if (typeof inputRef === 'function') inputRef(node)
    else if (inputRef) inputRef.current = node
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(({ code }) => {
        onSubmit(code)
        reset()
      })}
      className={cn('rounded-2xl bg-primary-900 p-4 sm:p-5', className)}
    >
      <label htmlFor={FIELD_ID} className="font-semibold">
        Código de la entrada
      </label>
      <p id={`${FIELD_ID}-hint`} className="text-sm text-primary-200">
        Está impreso debajo del QR.
      </p>
      <input
        id={FIELD_ID}
        ref={setRefs}
        {...field}
        onChange={(e) => {
          e.target.value = formatCodeInput(e.target.value)
          void onChange(e)
        }}
        type="text"
        inputMode="text"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="characters"
        spellCheck={false}
        enterKeyHint="go"
        maxLength={12}
        placeholder="EY-XXXX-XXXX"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${FIELD_ID}-error` : `${FIELD_ID}-hint`}
        className={cn(
          'mt-2 h-16 w-full rounded-lg border-2 bg-white px-4 font-display text-2xl font-bold tracking-wide text-gray-950 uppercase tabular-nums placeholder:font-semibold placeholder:text-gray-500 focus-visible:outline-accent sm:text-3xl',
          error ? 'border-danger' : 'border-transparent',
        )}
      />
      {error && (
        <p id={`${FIELD_ID}-error`} role="alert" className="mt-2 animate-fade text-sm font-semibold text-danger-soft">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" loading={pending} className="mt-3 w-full">
        Registrar ingreso
      </Button>
    </form>
  )
}
