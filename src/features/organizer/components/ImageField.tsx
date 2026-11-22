import { useState, type ChangeEvent } from 'react'
import { Button } from '../../../components/ui/Button'
import { Field, describedBy } from '../../../components/ui/Field'
import { cn } from '../../../lib/cn'
import { readImageFile } from '../event-utils'

interface ImageFieldProps {
  value: string | null
  onChange: (value: string | null) => void
  disabled?: boolean
}

const ID = 'event-image'
const HINT = 'Opcional. JPG, PNG o WebP de hasta 1,5 MB, en formato vertical. Sin imagen, dibujamos un cartel con el nombre y la fecha.'

/** Imagen del cartel: se lee como data URL y se muestra antes de guardar. */
export function ImageField({ value, onChange, disabled = false }: ImageFieldProps) {
  const [error, setError] = useState<string>()
  const [reading, setReading] = useState(false)

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // permite volver a elegir el mismo archivo
    if (!file) return
    setReading(true)
    try {
      onChange(await readImageFile(file))
      setError(undefined)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos leer la imagen. Prueba con otro archivo.')
    } finally {
      setReading(false)
    }
  }

  return (
    <Field id={ID} label="Imagen del cartel" hint={HINT} error={error}>
      <div className="flex flex-wrap items-center gap-4">
        {value && (
          <img
            src={value}
            alt="Imagen elegida para el cartel"
            className="aspect-[3/4] w-24 rounded-lg border border-line object-cover"
          />
        )}
        <div className="flex flex-wrap items-center gap-2">
          <input
            id={ID}
            type="file"
            accept="image/*"
            disabled={disabled || reading}
            aria-describedby={describedBy(ID, HINT, error)}
            aria-invalid={error ? true : undefined}
            onChange={(e) => void handleChange(e)}
            className="peer sr-only"
          />
          <label
            htmlFor={ID}
            className={cn(
              'inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold text-fg transition-colors select-none hover:border-primary-300 hover:bg-primary-50',
              'peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus peer-focus-visible:outline-solid',
              'peer-disabled:pointer-events-none peer-disabled:opacity-50',
            )}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
              <path
                d="M2.5 11.5v1.5h11v-1.5M8 10V3M5 5.5 8 2.5l3 3"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {reading ? 'Leyendo imagen…' : value ? 'Cambiar imagen' : 'Elegir imagen'}
          </label>
          {value && !disabled && (
            <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
              Quitar imagen
            </Button>
          )}
        </div>
      </div>
    </Field>
  )
}
