import { Controller, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { Field, describedBy } from '../../../components/ui/Field'
import { Input } from '../../../components/ui/Input'
import { env } from '../../../config/env'
import { formatCardNumber, formatCvc, formatExpiry } from '../card-format'
import type { CheckoutValues } from '../schemas'
import { StepLegend } from './StepLegend'

interface CardFieldsProps {
  control: Control<CheckoutValues>
  register: UseFormRegister<CheckoutValues>
  errors: FieldErrors<CheckoutValues>
  disabled?: boolean
}

/** Paso 3: datos de la tarjeta. Número, vencimiento y CVC se formatean al escribir. */
export function CardFields({ control, register, errors, disabled }: CardFieldsProps) {
  const numberError = errors.cardNumber?.message
  const holderError = errors.cardHolder?.message
  const expiryError = errors.cardExpiry?.message
  const cvcError = errors.cardCvc?.message

  return (
    <fieldset className="flex flex-col gap-4" disabled={disabled}>
      <StepLegend number={3}>Paga con tarjeta</StepLegend>

      <div className="grid grid-cols-2 gap-x-4 gap-y-5">
        <Field id="card-number" label="Número de la tarjeta" error={numberError} className="col-span-2">
          <Controller
            control={control}
            name="cardNumber"
            render={({ field }) => (
              <Input
                id="card-number"
                ref={field.ref}
                name={field.name}
                value={field.value}
                onBlur={field.onBlur}
                onChange={(event) => field.onChange(formatCardNumber(event.target.value))}
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="0000 0000 0000 0000"
                invalid={Boolean(numberError)}
                aria-describedby={describedBy('card-number', undefined, numberError)}
                className="font-medium tracking-wide tabular-nums"
              />
            )}
          />
        </Field>

        <Field id="card-holder" label="Titular" hint="Como aparece en la tarjeta" error={holderError} className="col-span-2">
          <Input
            id="card-holder"
            {...register('cardHolder')}
            autoComplete="cc-name"
            autoCapitalize="words"
            invalid={Boolean(holderError)}
            aria-describedby={describedBy('card-holder', 'Como aparece en la tarjeta', holderError)}
          />
        </Field>

        <Field id="card-expiry" label="Vencimiento (MM/AA)" error={expiryError}>
          <Controller
            control={control}
            name="cardExpiry"
            render={({ field }) => (
              <Input
                id="card-expiry"
                ref={field.ref}
                name={field.name}
                value={field.value}
                onBlur={field.onBlur}
                onChange={(event) => field.onChange(formatExpiry(event.target.value))}
                inputMode="numeric"
                autoComplete="cc-exp"
                placeholder="MM/AA"
                invalid={Boolean(expiryError)}
                aria-describedby={describedBy('card-expiry', undefined, expiryError)}
                className="tabular-nums"
              />
            )}
          />
        </Field>

        <Field id="card-cvc" label="CVC" hint="3 o 4 dígitos al reverso" error={cvcError}>
          <Controller
            control={control}
            name="cardCvc"
            render={({ field }) => (
              <Input
                id="card-cvc"
                ref={field.ref}
                name={field.name}
                value={field.value}
                onBlur={field.onBlur}
                onChange={(event) => field.onChange(formatCvc(event.target.value))}
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder="123"
                invalid={Boolean(cvcError)}
                aria-describedby={describedBy('card-cvc', '3 o 4 dígitos al reverso', cvcError)}
                className="tabular-nums"
              />
            )}
          />
        </Field>
      </div>

      {env.useMocks && (
        <p className="flex items-start gap-2 rounded-lg bg-gray-50 px-3.5 py-2.5 text-sm text-fg-muted">
          <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary-500">
            <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M10 9v5M10 6.2v.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span>Pago de prueba: cualquier tarjeta funciona; una terminada en 0000 se rechaza.</span>
        </p>
      )}
    </fieldset>
  )
}
