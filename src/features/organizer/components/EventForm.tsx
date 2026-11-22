import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useForm, useWatch, type Resolver } from 'react-hook-form'
import { isApiError } from '../../../api/http'
import type { EventInput, EventItem, EventStatus } from '../../../api/types'
import { Button } from '../../../components/ui/Button'
import { Field, describedBy } from '../../../components/ui/Field'
import { Input } from '../../../components/ui/Input'
import { Select } from '../../../components/ui/Select'
import { Textarea } from '../../../components/ui/Textarea'
import { CATEGORIES, CITIES, categorySingular } from '../../../lib/labels'
import { hasCommitments, isDatePast, occupiedBySector, toIso, toLocalInput } from '../event-utils'
import { eventFormSchema, type EventFormInput, type EventFormValues } from '../schemas'
import type { SaveIntent } from '../types'
import { FormAlert } from './FormAlert'
import { ImageField } from './ImageField'
import { PosterPreview } from './PosterPreview'
import { SectorsFieldset } from './SectorsFieldset'

interface EventFormProps {
  /** Evento a editar. Sin él, el formulario crea uno nuevo. */
  event?: EventItem
  /** Solo lectura (evento cancelado). */
  readOnly?: boolean
  /** Botón que está guardando ahora, para mostrar su spinner. */
  pendingIntent: SaveIntent | null
  /** Error de la última mutación. */
  error: unknown
  onSave: (input: EventInput, intent: SaveIntent) => void
}

/** Bloque del formulario al que pertenece un error del servidor, según `error.code`. */
type ErrorBlock = 'place' | 'sectors' | 'general'

function errorBlock(error: unknown): ErrorBlock {
  if (!isApiError(error)) return 'general'
  if (error.code === 'event_has_commitments') return 'place'
  if (error.code === 'capacity_below_sold' || error.code === 'sector_has_sales') return 'sectors'
  return 'general'
}

const LOCKED_NOTE_ID = 'event-place-locked'
const PUBLISH_BLOCKED_ID = 'event-publish-blocked'
/** Clases de un campo bloqueado (`readOnly`): se ve fijo, pero se puede leer y enfocar. */
const LOCKED_CONTROL = 'read-only:cursor-default read-only:border-gray-200 read-only:bg-gray-50 read-only:text-fg-muted'

function defaultsFor(event?: EventItem): EventFormInput {
  if (!event) {
    return {
      name: '',
      description: '',
      category: 'concert',
      date: '',
      venue: '',
      city: '',
      imageUrl: null,
      sectors: [{ name: '', price: '', capacity: '' }],
    }
  }
  return {
    name: event.name,
    description: event.description,
    category: event.category,
    date: toLocalInput(event.date),
    venue: event.venue,
    city: event.city,
    imageUrl: event.imageUrl,
    sectors: event.sectors.map((s) => ({ id: s.id, name: s.name, price: String(s.price), capacity: String(s.capacity) })),
  }
}

/**
 * Arma el `EventInput`. Si la fecha no cambió (o está bloqueada), se envía la
 * fecha guardada tal cual: `datetime-local` pierde los segundos y el servidor
 * lo tomaría como un cambio de fecha.
 */
function toInput(values: EventFormValues, status: EventStatus, event: EventItem | undefined, locked: boolean): EventInput {
  const keepDate = event && (locked || values.date === toLocalInput(event.date))
  return {
    name: values.name,
    description: values.description,
    category: values.category,
    date: keepDate ? event.date : toIso(values.date),
    venue: locked && event ? event.venue : values.venue,
    city: locked && event ? event.city : values.city,
    imageUrl: values.imageUrl,
    status,
    sectors: values.sectors.map((s) => ({ id: s.id, name: s.name, price: s.price, capacity: s.capacity })),
  }
}

/** Estado que envía cada botón. "update" conserva el estado actual (publicado). */
function statusFor(intent: SaveIntent, event: EventItem | undefined): EventStatus {
  if (intent === 'publish') return 'published'
  if (intent === 'draft') return 'draft'
  return event?.status ?? 'draft'
}

interface SectionProps {
  id: string
  title: string
  description?: string
  children: ReactNode
}

function Section({ id, title, description, children }: SectionProps) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-5 border-t border-line pt-8 first:border-t-0 first:pt-0">
      <div className="flex flex-col gap-1">
        <h2 id={id} className="text-xl">
          {title}
        </h2>
        {description && <p className="max-w-[60ch] text-sm text-fg-muted">{description}</p>}
      </div>
      {children}
    </section>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary-700">
      <rect x="4" y="9" width="12" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

/**
 * Formulario de evento con vista previa del cartel. Crea o edita según reciba `event`.
 *
 * Transiciones (§20.4): al crear, borrador o publicado; un borrador se guarda
 * o se publica; un publicado solo guarda cambios (cancelar está en su página);
 * un cancelado se muestra en solo lectura. Con ventas o reservas, la fecha, el
 * lugar y la ciudad quedan fijos y los sectores no bajan de lo ocupado.
 */
export function EventForm({ event, readOnly = false, pendingIntent, error, onSave }: EventFormProps) {
  const isNew = !event
  const isDraft = isNew || event.status === 'draft'
  /** Botón principal (Enter): publicar al crear o en un borrador; guardar cambios en un publicado. */
  const primaryIntent: SaveIntent = isDraft ? 'publish' : 'update'

  const occupiedById = useMemo(() => occupiedBySector(event), [event])
  const locked = !readOnly && hasCommitments(event)

  // Un esquema por botón: publicar exige fecha futura; un borrador, no.
  const resolvers = useMemo(() => {
    const originalDate = event ? toLocalInput(event.date) : undefined
    const make = (requireFutureDate: boolean, keepOriginal: boolean) =>
      zodResolver(
        eventFormSchema({ requireFutureDate, originalDate: keepOriginal ? originalDate : undefined, occupiedById }),
      )
    return { draft: make(false, false), publish: make(true, false), update: make(true, true) }
  }, [event, occupiedById])
  const resolversRef = useRef(resolvers)
  useEffect(() => {
    resolversRef.current = resolvers
  }, [resolvers])
  // Mientras se escribe se valida como borrador; al tocar un botón, con sus reglas.
  const intentRef = useRef<SaveIntent>(isDraft ? 'draft' : 'update')
  const resolver = useCallback<Resolver<EventFormInput, unknown, EventFormValues>>(
    (values, context, options) => resolversRef.current[intentRef.current](values, context, options),
    [],
  )

  const form = useForm<EventFormInput, unknown, EventFormValues>({
    resolver,
    defaultValues: defaultsFor(event),
    mode: 'onTouched',
  })
  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = form
  const imageUrl = useWatch({ control, name: 'imageUrl' })
  const date = useWatch({ control, name: 'date' })

  const minDate = useMemo(() => toLocalInput(new Date().toISOString()), [])
  const publishBlocked = isDraft && !readOnly && isDatePast(date)

  const block = errorBlock(error)
  const blockAlertRef = useRef<HTMLDivElement>(null)
  // Un error de un bloque (lugar o sectores) se muestra junto a ese bloque y recibe el foco.
  useEffect(() => {
    if (error && block !== 'general') blockAlertRef.current?.focus()
  }, [error, block])

  const saving = pendingIntent !== null

  function submit(intent: SaveIntent) {
    intentRef.current = intent
    return handleSubmit((values) => onSave(toInput(values, statusFor(intent, event), event, locked), intent))
  }

  const fieldError = (name: 'name' | 'description' | 'category' | 'date' | 'venue' | 'city') => errors[name]?.message
  const placeDescribedBy = (id: string, hint: string | undefined, err: string | undefined) =>
    [describedBy(id, hint, err), locked ? LOCKED_NOTE_ID : undefined].filter(Boolean).join(' ') || undefined
  const dateHint = 'Hora de Bolivia.'

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-12">
      <aside aria-label="Vista previa" className="lg:sticky lg:top-24 lg:order-2 lg:self-start">
        <PosterPreview
          control={control}
          eventId={event?.id ?? 'nuevo-evento'}
          caption={readOnly ? 'Cartel del evento' : undefined}
        />
      </aside>

      <form
        noValidate
        onSubmit={(e) => {
          if (publishBlocked && primaryIntent === 'publish') {
            e.preventDefault()
            return
          }
          void submit(primaryIntent)(e)
        }}
        className="flex flex-col gap-8 lg:order-1"
      >
        <fieldset disabled={readOnly || saving} className="flex min-w-0 flex-col gap-8">
          <Section id="seccion-evento" title="El evento">
            <Field id="event-name" label="Nombre" error={fieldError('name')}>
              <Input
                id="event-name"
                autoComplete="off"
                placeholder="Por ejemplo: Tormenta Andina en vivo"
                invalid={Boolean(errors.name)}
                aria-describedby={describedBy('event-name', undefined, fieldError('name'))}
                {...register('name')}
              />
            </Field>
            <Field id="event-category" label="Categoría" error={fieldError('category')} className="sm:max-w-xs">
              <Select
                id="event-category"
                invalid={Boolean(errors.category)}
                aria-describedby={describedBy('event-category', undefined, fieldError('category'))}
                {...register('category')}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {categorySingular[c]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              id="event-description"
              label="Descripción"
              hint="Qué se presenta, quiénes participan y a qué hora abren las puertas."
              error={fieldError('description')}
            >
              <Textarea
                id="event-description"
                rows={5}
                invalid={Boolean(errors.description)}
                aria-describedby={describedBy(
                  'event-description',
                  'Qué se presenta, quiénes participan y a qué hora abren las puertas.',
                  fieldError('description'),
                )}
                {...register('description')}
              />
            </Field>
          </Section>

          <Section id="seccion-lugar" title="Fecha y lugar">
            {locked && (
              <div id={LOCKED_NOTE_ID} className="flex gap-3 rounded-xl bg-primary-50 p-4 text-sm text-primary-950">
                <LockIcon />
                <p className="max-w-[60ch]">
                  <strong className="font-semibold">La fecha, el lugar y la ciudad quedan fijos.</strong> El evento ya
                  tiene entradas vendidas o reservadas, y esas entradas muestran estos datos. Puedes cambiar el nombre,
                  la descripción, el cartel y los sectores.
                </p>
              </div>
            )}
            {Boolean(error) && block === 'place' && <FormAlert ref={blockAlertRef} error={error} />}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="event-date" label="Fecha y hora de inicio" hint={dateHint} error={fieldError('date')}>
                <Input
                  id="event-date"
                  type="datetime-local"
                  min={isDraft ? minDate : undefined}
                  readOnly={locked}
                  invalid={Boolean(errors.date)}
                  className={LOCKED_CONTROL}
                  aria-describedby={placeDescribedBy('event-date', dateHint, fieldError('date'))}
                  {...register('date')}
                />
              </Field>
              <Field id="event-city" label="Ciudad" error={fieldError('city')}>
                {locked ? (
                  <Input
                    id="event-city"
                    readOnly
                    className={LOCKED_CONTROL}
                    aria-describedby={placeDescribedBy('event-city', undefined, fieldError('city'))}
                    {...register('city')}
                  />
                ) : (
                  <Select
                    id="event-city"
                    invalid={Boolean(errors.city)}
                    aria-describedby={describedBy('event-city', undefined, fieldError('city'))}
                    {...register('city')}
                  >
                    <option value="" disabled>
                      Elige la ciudad
                    </option>
                    {CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
            <Field id="event-venue" label="Lugar" error={fieldError('venue')}>
              <Input
                id="event-venue"
                autoComplete="off"
                placeholder="Por ejemplo: Teatro Municipal"
                readOnly={locked}
                invalid={Boolean(errors.venue)}
                className={LOCKED_CONTROL}
                aria-describedby={placeDescribedBy('event-venue', undefined, fieldError('venue'))}
                {...register('venue')}
              />
            </Field>
          </Section>

          <Section id="seccion-imagen" title="Cartel">
            <ImageField
              value={imageUrl}
              disabled={readOnly || saving}
              onChange={(value) => setValue('imageUrl', value, { shouldDirty: true })}
            />
          </Section>

          <Section
            id="seccion-sectores"
            title="Sectores y precios"
            description={
              locked
                ? 'Cada sector tiene su precio por entrada y su cupo. Un sector con entradas vendidas o reservadas no se puede quitar, y su cupo no baja de lo ocupado. Un precio nuevo solo vale para las compras nuevas.'
                : 'Cada sector tiene su precio por entrada y su cupo. Nunca se vende más que el cupo.'
            }
          >
            <SectorsFieldset
              form={form}
              occupiedById={occupiedById}
              suggest={isNew}
              disabled={readOnly}
              serverError={
                Boolean(error) && block === 'sectors' ? <FormAlert ref={blockAlertRef} error={error} /> : undefined
              }
            />
          </Section>
        </fieldset>

        {!readOnly && (
          <div className="flex flex-col gap-4 border-t border-line pt-6">
            {Boolean(error) && block === 'general' && <FormAlert error={error} />}
            {publishBlocked && (
              <p id={PUBLISH_BLOCKED_ID} className="rounded-xl bg-warning-soft p-4 text-sm text-gray-900">
                <strong className="font-semibold">La fecha del evento ya pasó.</strong> Para publicarlo, elige una fecha y
                hora futuras. Mientras tanto, puedes guardarlo como borrador.
              </p>
            )}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
              {isDraft ? (
                <>
                  <Button
                    variant="secondary"
                    loading={pendingIntent === 'draft'}
                    disabled={saving}
                    onClick={() => void submit('draft')()}
                  >
                    Guardar borrador
                  </Button>
                  <Button
                    type="submit"
                    loading={pendingIntent === 'publish'}
                    disabled={saving || publishBlocked}
                    aria-describedby={publishBlocked ? PUBLISH_BLOCKED_ID : undefined}
                  >
                    Publicar evento
                  </Button>
                </>
              ) : (
                <Button type="submit" loading={pendingIntent === 'update'} disabled={saving}>
                  Guardar cambios
                </Button>
              )}
            </div>
          </div>
        )}
      </form>
    </div>
  )
}
