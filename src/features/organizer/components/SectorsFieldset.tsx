import type { ReactNode } from 'react'
import { useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form'
import { Button } from '../../../components/ui/Button'
import { Field, describedBy } from '../../../components/ui/Field'
import { Input } from '../../../components/ui/Input'
import { cn } from '../../../lib/cn'
import { formatNumber } from '../../../lib/format'
import type { EventFormInput, EventFormValues } from '../schemas'

const MAX_SECTORS = 12
const SUGGESTED = ['General', 'Preferencia', 'VIP']

interface SectorsFieldsetProps {
  form: UseFormReturn<EventFormInput, unknown, EventFormValues>
  /** Cupos ocupados (vendidos + reservados) por id de sector, al editar. */
  occupiedById: ReadonlyMap<string, number>
  /** Muestra los sectores típicos para empezar rápido (al crear). */
  suggest: boolean
  disabled?: boolean
  /** Error del servidor sobre los sectores (cupo menor a lo ocupado o sector con ventas). */
  serverError?: ReactNode
}

const emptySector = { name: '', price: '', capacity: '' }

/** Sectores del evento: nombre, precio y cupo. Mínimo uno. */
export function SectorsFieldset({ form, occupiedById, suggest, disabled = false, serverError }: SectorsFieldsetProps) {
  const {
    control,
    register,
    setValue,
    setFocus,
    formState: { errors },
  } = form
  const { fields, append, remove } = useFieldArray({ control, name: 'sectors', keyName: 'key' })
  const sectors = useWatch({ control, name: 'sectors' }) ?? []

  const names = new Set(sectors.map((s) => s.name.trim().toLowerCase()))
  const suggestions = SUGGESTED.filter((name) => !names.has(name.toLowerCase()))
  const totalCapacity = sectors.reduce((sum, s) => {
    const n = Number(s.capacity)
    return Number.isInteger(n) && n > 0 ? sum + n : sum
  }, 0)
  const arrayError = errors.sectors?.root?.message ?? errors.sectors?.message

  function addSector(name = '') {
    if (fields.length >= MAX_SECTORS) return
    const first = sectors[0]
    const onlyEmpty = sectors.length === 1 && first && !first.name.trim() && !first.price && !first.capacity
    if (name && onlyEmpty) {
      setValue('sectors.0.name', name, { shouldDirty: true })
      setFocus('sectors.0.price')
      return
    }
    append({ ...emptySector, name }, { focusName: `sectors.${fields.length}.${name ? 'price' : 'name'}` })
  }

  return (
    <div className="flex flex-col gap-4">
      {suggest && !disabled && suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-fg-muted">Sectores típicos:</span>
          {suggestions.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => addSector(name)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-dashed border-primary-300 bg-white px-3 text-sm font-semibold text-primary-700 hover:bg-primary-50"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
                <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              {name}
            </button>
          ))}
        </div>
      )}

      <ul className="flex flex-col gap-3">
        {fields.map((field, index) => {
          const sectorId = sectors[index]?.id
          const occupied = sectorId ? (occupiedById.get(sectorId) ?? 0) : 0
          const fieldErrors = errors.sectors?.[index]
          const nameId = `sector-${index}-name`
          const priceId = `sector-${index}-price`
          const capacityId = `sector-${index}-capacity`
          const noteId = `sector-${index}-occupied`
          const capacityHint = occupied > 0 && !disabled ? `Mínimo ${formatNumber(occupied)}` : undefined
          const label = sectors[index]?.name.trim() || `${index + 1}`
          const canRemove = occupied === 0

          return (
            <li
              key={field.key}
              className={cn(
                'grid grid-cols-2 gap-x-3 gap-y-4 rounded-xl border border-line bg-surface p-4 sm:items-start',
                fields.length > 1 && !disabled ? 'sm:grid-cols-[minmax(0,1fr)_8.5rem_8.5rem_auto]' : 'sm:grid-cols-[minmax(0,1fr)_8.5rem_8.5rem]',
              )}
            >
              <Field id={nameId} label="Sector" error={fieldErrors?.name?.message} className="col-span-2 sm:col-span-1">
                <Input
                  id={nameId}
                  placeholder="General, Platea, VIP…"
                  autoComplete="off"
                  invalid={Boolean(fieldErrors?.name)}
                  aria-describedby={describedBy(nameId, undefined, fieldErrors?.name?.message)}
                  {...register(`sectors.${index}.name`)}
                />
              </Field>

              <Field id={priceId} label="Precio" error={fieldErrors?.price?.message}>
                <div className="relative">
                  <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-fg-muted">
                    Bs
                  </span>
                  <Input
                    id={priceId}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    placeholder="0"
                    className="pl-10 tabular-nums"
                    invalid={Boolean(fieldErrors?.price)}
                    aria-describedby={describedBy(priceId, undefined, fieldErrors?.price?.message)}
                    {...register(`sectors.${index}.price`)}
                  />
                </div>
              </Field>

              <Field id={capacityId} label="Cupo" hint={capacityHint} error={fieldErrors?.capacity?.message}>
                <Input
                  id={capacityId}
                  type="number"
                  inputMode="numeric"
                  min={Math.max(1, occupied)}
                  step={1}
                  placeholder="500"
                  className="tabular-nums"
                  invalid={Boolean(fieldErrors?.capacity)}
                  aria-describedby={
                    [describedBy(capacityId, capacityHint, fieldErrors?.capacity?.message), occupied > 0 && !disabled ? noteId : undefined]
                      .filter(Boolean)
                      .join(' ') || undefined
                  }
                  {...register(`sectors.${index}.capacity`)}
                />
              </Field>

              {!disabled && fields.length > 1 && canRemove && (
                <div className="col-span-2 flex justify-end sm:col-span-1 sm:pt-7">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => remove(index)}
                    aria-label={`Quitar sector ${label}`}
                    className="-mr-2 sm:mr-0"
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
                      <path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                    <span className="sm:sr-only">Quitar</span>
                  </Button>
                </div>
              )}

              {occupied > 0 && !disabled && (
                <p id={noteId} className="col-span-2 -mt-1 text-sm text-fg-muted sm:col-span-full">
                  <span className="font-semibold text-fg tabular-nums">{formatNumber(occupied)}</span> ocupados
                  (vendidos + reservados): el sector no se puede quitar.
                </p>
              )}
            </li>
          )
        })}
      </ul>

      {arrayError && (
        <p role="alert" className="text-sm text-danger">
          {arrayError}
        </p>
      )}
      {serverError}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {!disabled && fields.length < MAX_SECTORS ? (
          <Button variant="secondary" size="sm" onClick={() => addSector()}>
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
              <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Agregar sector
          </Button>
        ) : (
          <span />
        )}
        <p className="text-sm text-fg-muted" aria-live="polite">
          Cupo total:{' '}
          <span className="font-semibold text-fg tabular-nums">{formatNumber(totalCapacity)}</span>{' '}
          {totalCapacity === 1 ? 'entrada' : 'entradas'}
        </p>
      </div>
    </div>
  )
}
