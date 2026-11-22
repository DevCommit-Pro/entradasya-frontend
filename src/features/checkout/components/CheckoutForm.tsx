import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router'
import { errorMessage } from '../../../api/http'
import type { EventItem } from '../../../api/types'
import { Poster } from '../../../components/brand/Poster'
import { BackLink } from '../../../components/ui/BackLink'
import { Button } from '../../../components/ui/Button'
import { formatDateLong, formatMoney, formatTime } from '../../../lib/format'
import { MAX_TICKETS_PER_ORDER } from '../../../lib/labels'
import { useSession } from '../../../session/useSession'
import { usePurchaseAttempt } from '../hooks/usePurchaseAttempt'
import { checkoutSchema, type CheckoutValues } from '../schemas'
import { capitalize } from '../text'
import { CardFields } from './CardFields'
import { MobilePayBar } from './MobilePayBar'
import { PurchaseConflict } from './PurchaseConflict'
import { PurchaseProgress } from './PurchaseProgress'
import { PurchaseSummary } from './PurchaseSummary'
import { QuantityPicker } from './QuantityPicker'
import { SectorPicker } from './SectorPicker'
import { UncertainPurchase } from './UncertainPurchase'

const FORM_ID = 'checkout-form'

/** Sector inicial: el de `?sector=` si tiene cupo; si no, el primero disponible. */
function initialSector(event: EventItem, requested: string | null): string {
  const available = event.sectors.filter((s) => s.available > 0)
  return available.find((s) => s.id === requested)?.id ?? available[0]?.id ?? ''
}

interface CheckoutFormProps {
  event: EventItem
  /** Avisa que empezó el pago (la página deja de evaluar si el evento está agotado). */
  onPurchaseStart: () => void
}

/**
 * Formulario de compra de un evento a la venta. Cada "Pagar" es un intento con
 * su propia `Idempotency-Key` y un payload congelado (ver `usePurchaseAttempt`).
 * Con la orden creada (200/201/202) navega al resultado, que sondea su estado.
 */
export function CheckoutForm({ event, onPurchaseStart }: CheckoutFormProps) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useSession()
  const { phase, submit, retry, startOver } = usePurchaseAttempt((order) => {
    void navigate(`/compras/${order.id}`, { viewTransition: true })
  })
  const errorRef = useRef<HTMLDivElement>(null)

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      sectorId: initialSector(event, searchParams.get('sector')),
      quantity: 1,
      cardNumber: '',
      cardHolder: user?.name ?? '',
      cardExpiry: '',
      cardCvc: '',
    },
  })

  const sectorId = useWatch({ control, name: 'sectorId' })
  const quantity = useWatch({ control, name: 'quantity' })
  const sector = event.sectors.find((s) => s.id === sectorId && s.available > 0)
  const maxQuantity = sector ? Math.min(MAX_TICKETS_PER_ORDER, sector.available) : 1
  const editing = phase.kind === 'editing'
  const submitError = editing ? phase.error : null
  // Con un intento enviado, el resumen muestra lo que se envió, no el formulario.
  const attempt = editing ? null : phase.attempt
  const shownSector = attempt ? { name: attempt.sectorName, price: attempt.unitPrice } : sector
  const shownQuantity = attempt ? attempt.input.quantity : quantity

  // Si el cupo del sector baja (otra compra, refresco), la cantidad se ajusta.
  useEffect(() => {
    if (quantity > maxQuantity) setValue('quantity', maxQuantity)
  }, [quantity, maxQuantity, setValue])

  useEffect(() => {
    if (submitError) errorRef.current?.focus()
  }, [submitError])

  function onSubmit(values: CheckoutValues) {
    if (!sector) return
    const started = submit({
      input: {
        eventId: event.id,
        sectorId: values.sectorId,
        quantity: values.quantity,
        card: {
          number: values.cardNumber.replace(/\s/g, ''),
          holder: values.cardHolder.trim(),
          expiry: values.cardExpiry,
          cvc: values.cardCvc,
        },
      },
      sectorName: sector.name,
      unitPrice: sector.price,
      total: sector.price * values.quantity,
    })
    if (!started) return
    onPurchaseStart()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="grid items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex min-w-0 flex-col gap-8">
        <header className="flex flex-col gap-4">
          <BackLink to={`/eventos/${event.id}`}>Volver al evento</BackLink>
          <h1 className="text-3xl sm:text-4xl">Comprar entradas</h1>
          {/* Resumen compacto del evento (en escritorio está en el panel lateral). */}
          <div className="flex items-center gap-4 lg:hidden">
            <Poster event={event} bare className="size-16 shrink-0 rounded-lg" />
            <div className="flex min-w-0 flex-col">
              <p className="truncate font-display text-lg font-extrabold tracking-tight text-fg">{event.name}</p>
              <p className="text-sm text-fg-muted">
                {capitalize(formatDateLong(event.date))}, {formatTime(event.date)}
              </p>
              <p className="truncate text-sm text-fg-muted">
                {event.venue}, {event.city}
              </p>
            </div>
          </div>
          <p className="hidden max-w-[60ch] text-lg text-fg-muted lg:block">
            Elige el sector y la cantidad de entradas para {event.name}, y paga con tu tarjeta.
          </p>
        </header>

        {submitError !== null && (
          <div
            ref={errorRef}
            tabIndex={-1}
            role="alert"
            className="flex animate-fade flex-col gap-1 rounded-2xl bg-danger-soft p-5 text-gray-900"
          >
            <p className="font-semibold">La compra no se registró</p>
            <p>{errorMessage(submitError)}</p>
          </div>
        )}

        {phase.kind === 'sending' && phase.uncertainty === null && <PurchaseProgress total={phase.attempt.total} />}

        {(phase.kind === 'uncertain' || (phase.kind === 'sending' && phase.uncertainty !== null)) && (
          <UncertainPurchase
            attempt={phase.attempt}
            cause={phase.uncertainty?.cause ?? null}
            lastError={phase.uncertainty?.lastError ?? null}
            retrying={phase.kind === 'sending'}
            onRetry={retry}
            onStartOver={startOver}
          />
        )}

        {phase.kind === 'conflict' && <PurchaseConflict attempt={phase.attempt} error={phase.error} onStartOver={startOver} />}

        {editing && (
          <form
            id={FORM_ID}
            noValidate
            onSubmit={(e) => void handleSubmit(onSubmit)(e)}
            className="flex flex-col gap-10"
          >
            <SectorPicker
              sectors={event.sectors}
              value={sectorId}
              onChange={(id) => setValue('sectorId', id, { shouldValidate: true })}
              error={errors.sectorId?.message}
            />
            <QuantityPicker
              value={quantity}
              max={maxQuantity}
              onChange={(n) => setValue('quantity', Math.max(1, Math.min(n, maxQuantity)))}
              disabled={!sector}
            />
            <CardFields control={control} register={register} errors={errors} />
          </form>
        )}

        {editing && <MobilePayBar sector={sector} quantity={quantity} formId={FORM_ID} busy={isSubmitting} />}
      </div>

      <div className="hidden lg:sticky lg:top-24 lg:block">
        <PurchaseSummary
          event={event}
          sector={shownSector}
          quantity={shownQuantity}
          action={
            editing ? (
              <Button type="submit" form={FORM_ID} size="lg" className="w-full" disabled={!sector || isSubmitting}>
                Pagar {formatMoney(sector ? sector.price * quantity : 0)}
              </Button>
            ) : (
              <p className="text-sm text-fg-muted">
                {phase.kind === 'sending'
                  ? 'Estamos registrando esta compra. No vuelvas a pagar.'
                  : 'Estos datos quedan fijos hasta saber qué pasó con la compra.'}
              </p>
            )
          }
        />
      </div>
    </div>
  )
}
