/** Primera letra en mayúscula: "sábado 21 de noviembre" → "Sábado 21 de noviembre". */
export function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase('es-BO') + text.slice(1)
}
