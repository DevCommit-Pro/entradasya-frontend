/**
 * Contratos de la API (contrato v1.2, `docs/contrato-api.md` §19–§21).
 * Los nombres van en inglés; los textos visibles se traducen en `lib/labels.ts`.
 * Si un servicio responde distinto, se adapta en `api/<servicio>.ts`, nunca en los componentes.
 */

// ---------- auth ----------
export type Role = 'customer' | 'organizer' | 'doorman'

export interface User {
  id: string
  name: string
  email: string
  role: Role
}

export interface AuthResponse {
  /** JWT con `sub`, `name`, `email`, `role` y `exp`. */
  token: string
  user: User
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  name: string
  email: string
  password: string
  /** El registro público solo crea clientes; si se omite, el backend asigna `customer`. */
  role?: 'customer'
}

// ---------- events ----------
export type EventStatus = 'draft' | 'published' | 'cancelled'
export type EventCategory = 'concert' | 'sports' | 'theater' | 'fair' | 'talk'

export interface Sector {
  id: string
  name: string
  /** Precio en bolivianos (Bs). */
  price: number
  capacity: number
  available: number
}

export interface EventItem {
  id: string
  organizerId: string
  name: string
  description: string
  category: EventCategory
  /** Fecha y hora de inicio, ISO 8601. */
  date: string
  venue: string
  city: string
  /** Imagen del evento. Si es null, la web dibuja un cartel tipográfico. */
  imageUrl: string | null
  status: EventStatus
  featured: boolean
  sectors: Sector[]
  createdAt: string
}

export interface EventFilters {
  q?: string
  category?: EventCategory
  city?: string
}

export interface SectorInput {
  id?: string
  name: string
  price: number
  capacity: number
}

export interface EventInput {
  name: string
  description: string
  category: EventCategory
  date: string
  venue: string
  city: string
  imageUrl: string | null
  status: EventStatus
  sectors: SectorInput[]
}

// ---------- orders ----------
export type OrderStatus = 'pending' | 'paid' | 'rejected' | 'cancelled'
export type OrderRejection = 'sold_out' | 'payment_declined'

export type PaymentStatus = 'not_started' | 'pending' | 'approved' | 'declined' | 'unknown'
export type TicketIssuanceStatus = 'not_started' | 'pending' | 'issued' | 'failed'
/** `completed`: terminaron los pasos obligatorios. `recovery_required`: falta reconciliar un paso técnico. */
export type ProcessingStatus = 'processing' | 'completed' | 'recovery_required'

export interface Order {
  id: string
  userId: string
  eventId: string
  eventName: string
  eventDate: string
  venue: string
  city: string
  sectorId: string
  sectorName: string
  quantity: number
  unitPrice: number
  total: number
  status: OrderStatus
  paymentStatus: PaymentStatus
  ticketIssuanceStatus: TicketIssuanceStatus
  processingStatus: ProcessingStatus
  rejectionReason: OrderRejection | null
  /** Últimos 4 dígitos de la tarjeta usada. */
  cardLast4: string
  /** false si el correo de confirmación no se pudo enviar (la compra sigue siendo válida). */
  emailSent: boolean
  ticketIds: string[]
  createdAt: string
}

export interface CardInput {
  number: string
  holder: string
  expiry: string
  cvc: string
}

export interface CreateOrderInput {
  eventId: string
  sectorId: string
  /** Entre 1 y 6 entradas por compra. */
  quantity: number
  card: CardInput
}

/** Códigos de éxito de `POST /orders`: 201 nueva y terminada, 200 repetición terminada, 202 en proceso. */
export type CreateOrderHttpStatus = 200 | 201 | 202

export interface CreateOrderResult {
  order: Order
  httpStatus: CreateOrderHttpStatus
}

export interface SectorSales {
  sectorId: string
  sectorName: string
  price: number
  sold: number
  capacity: number
  revenue: number
}

export interface DailySales {
  /** Fecha YYYY-MM-DD. */
  date: string
  sold: number
}

export interface SalesStats {
  eventId: string
  eventName: string
  eventDate: string
  status: EventStatus
  ticketsSold: number
  capacity: number
  revenue: number
  bySector: SectorSales[]
  byDay: DailySales[]
}

// ---------- tickets ----------
export type TicketStatus = 'valid' | 'used' | 'cancelled'

export interface Ticket {
  id: string
  /** Código único que va en el QR. */
  code: string
  orderId: string
  userId: string
  eventId: string
  eventName: string
  eventDate: string
  venue: string
  city: string
  sectorName: string
  holderName: string
  status: TicketStatus
  usedAt: string | null
  issuedAt: string
}

// ---------- checkin ----------
export type CheckinReason = 'invalid' | 'wrong_event' | 'already_used'

export interface CheckinInput {
  code: string
  eventId: string
}

export interface CheckinResult {
  result: 'allowed' | 'rejected'
  reason: CheckinReason | null
  code: string
  holderName: string | null
  sectorName: string | null
  /** Evento al que pertenece la entrada (útil cuando es de otro evento). */
  ticketEventName: string | null
  /** Hora del primer ingreso, si la entrada ya fue usada. */
  firstEntryAt: string | null
  checkedAt: string
}

export interface CheckinRecord {
  code: string
  holderName: string
  sectorName: string
  at: string
  doormanName: string
}

export interface CheckinStats {
  eventId: string
  entered: number
  issued: number
  recent: CheckinRecord[]
}

// ---------- errores ----------
/** Forma de los errores que devuelven todos los servicios. */
export interface ApiErrorBody {
  error: {
    code: string
    message: string
  }
}
