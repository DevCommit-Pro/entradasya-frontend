/** Formatos de los campos de la tarjeta mientras se escriben. */

/** "4242424242424242" → "4242 4242 4242 4242" (máximo 19 dígitos). */
export function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 19)
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ')
}

/** "0829" → "08/29". Un mes de un dígito mayor a 1 se completa: "9" → "09/". */
export function formatExpiry(value: string): string {
  let digits = value.replace(/\D/g, '').slice(0, 4)
  if (digits.length === 1 && Number(digits) > 1) digits = `0${digits}`
  if (digits.length < 3) return digits.length === 2 && value.length > 2 ? `${digits}/` : digits
  return `${digits.slice(0, 2)}/${digits.slice(2)}`
}

/** Solo dígitos, hasta 4. */
export function formatCvc(value: string): string {
  return value.replace(/\D/g, '').slice(0, 4)
}
