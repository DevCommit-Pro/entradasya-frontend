interface UsedStampProps {
  label: string
}

/** Sello sobre el QR de una entrada que ya no sirve (el mismo gesto que el sello de la portería). */
export function UsedStamp({ label }: UsedStampProps) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 m-auto h-fit w-fit rotate-[-10deg] rounded-xl border-4 border-primary-800 bg-white/85 px-5 py-1.5 font-display text-4xl font-extrabold tracking-tight text-primary-800"
    >
      {label}
    </span>
  )
}
