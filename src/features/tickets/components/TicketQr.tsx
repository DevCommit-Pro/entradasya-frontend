import { QRCodeSVG } from 'qrcode.react'
import { cn } from '../../../lib/cn'

interface TicketQrProps {
  code: string
  /** Lado máximo del QR en píxeles; en pantallas angostas se ajusta al ancho disponible. */
  size: number
  /** Atenúa el QR (entrada usada o vencida). */
  dimmed?: boolean
  /** Si es false, el QR se oculta a los lectores de pantalla. */
  labelled?: boolean
  className?: string
}

/** QR de la entrada sobre fondo blanco, con su zona de silencio (el padding del contenedor). */
export function TicketQr({ code, size, dimmed = false, labelled = true, className }: TicketQrProps) {
  return (
    <div className={cn('shrink-0 rounded-lg bg-white p-2 text-primary-950', className)}>
      <QRCodeSVG
        value={code}
        size={size}
        level="M"
        marginSize={0}
        fgColor="currentColor"
        bgColor="transparent"
        title={labelled ? `Código QR de la entrada ${code}` : undefined}
        aria-hidden={labelled ? undefined : true}
        role={labelled ? 'img' : undefined}
        style={{ maxWidth: size }}
        className={cn('mx-auto block h-auto w-full', dimmed && 'opacity-25')}
      />
    </div>
  )
}
