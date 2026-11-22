interface EmailNoticeProps {
  /** Texto de `orderEmailNotice(order)`. */
  message: string
}

/** El correo no salió: es informativo, la compra sigue siendo válida. */
export function EmailNotice({ message }: EmailNoticeProps) {
  return (
    <p className="flex items-start gap-3 rounded-2xl bg-info-soft p-4 text-gray-900">
      <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-gray-800">
        <path d="M3 5.5h14v9H3z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="m3.5 6 6.5 5 6.5-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      </svg>
      <span>{message}</span>
    </p>
  )
}
