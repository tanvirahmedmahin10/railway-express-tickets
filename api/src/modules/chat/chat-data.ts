import { ObjectId, type Filter } from "mongodb"

import { type UserRole } from "../../domain/roles.ts"
import {
  bookingCollection,
  type BookingDocument,
} from "../bookings/booking.model.ts"
import { paymentCollection, type Payment } from "../payment/payment.model.ts"
import { normalizeChatText } from "./faq-retrieval.ts"

/** Signed-in account whose data may be read for this chat turn. */
export interface ChatActor {
  id: string
  name: string
  email: string
  role: UserRole
}

/**
 * A data request the assistant is allowed to answer from the database.
 * Detection is deterministic so the model never decides what it may query.
 */
export type ChatDataIntent = "booking" | "payment"

/**
 * Only explicit data requests are detected. A policy question such as
 * "can I cancel my ticket?" must not silently pull the passenger's booking
 * into the answer, so the word "ticket" alone is not enough.
 */
const BOOKING_INTENT_PATTERNS: readonly RegExp[] = [
  /\b(latest|last|recent|current|newest)\s+(booking|bookings|reservation|ticket)\b/,
  /\bmy\s+(latest|last|recent|current)\s+(booking|bookings|reservation|ticket)\b/,
  /\b(booking|reservation)\s+(confirmation|details|status|reference|id)\b/,
  /\bconfirm(?:ation)?\s+(?:of|for)\s+(?:my\s+)?booking\b/,
  /\b(my|the)\s+pnr\b/,
  /\bshow\s+(me\s+)?my\s+(booking|bookings|reservation|ticket|pnr)\b/,
  /\b(see|view|check|look\s+at|find)\s+(my|the)\s+(booking|bookings|reservation|ticket|pnr)\b/,
  /\bwhere(?:'s|\s+is)\s+my\s+(booking|reservation|ticket|pnr)\b/,
  /\btransaction\s+id\s+(?:of|for)\s+(?:my\s+)?(?:latest|last|recent)\s+booking\b/,
]

const PAYMENT_INTENT_PATTERNS: readonly RegExp[] = [
  /\b(latest|last|recent|current|newest)\s+(payment|payments|transaction|transactions)\b/,
  /\b(transaction|tran|payment)\s+(id|reference|number|no|status)\b/,
  /\btran\s*id\b/,
  /\bval\s*id\b/,
  /\bmy\s+(latest|last|recent|current)\s+(payment|payments|transaction|transactions)\b/,
  /\bshow\s+(me\s+)?my\s+(payment|payments|transaction|transactions)\b/,
]

export function detectChatDataIntents(message: string): ChatDataIntent[] {
  const normalized = normalizeChatText(message)
  const intents: ChatDataIntent[] = []

  if (BOOKING_INTENT_PATTERNS.some((pattern) => pattern.test(normalized))) {
    intents.push("booking")
  }

  if (PAYMENT_INTENT_PATTERNS.some((pattern) => pattern.test(normalized))) {
    intents.push("payment")
  }

  return intents
}

function toObjectId(value: string): ObjectId | null {
  return ObjectId.isValid(value) ? new ObjectId(value) : null
}

function hasPaymentIntent(intents: readonly ChatDataIntent[]): boolean {
  return intents.includes("payment")
}

function hasBookingIntent(intents: readonly ChatDataIntent[]): boolean {
  return intents.includes("booking")
}

function formatBdt(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2)
}

/**
 * Stored references are normally `ObjectId`s, but early writes accepted plain
 * strings. Render either shape without throwing at chat time.
 */
function formatReference(value: unknown): string {
  if (typeof value === "string") {
    return value
  }

  if (value instanceof ObjectId) {
    return value.toHexString()
  }

  if (value && typeof value === "object" && "$oid" in value) {
    const oid = (value as { $oid?: unknown }).$oid

    if (typeof oid === "string") {
      return oid
    }
  }

  if (
    value &&
    typeof (value as { toHexString?: unknown }).toHexString === "function"
  ) {
    return (value as { toHexString: () => string }).toHexString()
  }

  return String(value)
}

/**
 * Dates normally arrive as `Date` instances, but hand-seeded documents may
 * still hold MongoDB extended JSON (`{ $date: "..." }`). Render both.
 */
function formatDate(value: unknown): string | null {
  if (value instanceof Date) {
    return value.toISOString()
  }

  if (typeof value === "string") {
    return value
  }

  if (value && typeof value === "object" && "$date" in value) {
    const raw = (value as { $date?: unknown }).$date

    if (typeof raw === "string") {
      return raw
    }
  }

  return null
}

function formatBookingTotal(booking: BookingDocument): number | null {
  if (
    typeof booking.pricing.totalFareBdt === "number" &&
    booking.pricing.totalFareBdt > 0
  ) {
    return booking.pricing.totalFareBdt
  }

  if (
    typeof booking.pricing.unitFareBdt === "number" &&
    booking.pricing.unitFareBdt > 0 &&
    booking.seatCount > 0
  ) {
    return booking.pricing.unitFareBdt * booking.seatCount
  }

  return null
}

function formatBookingBlock(booking: BookingDocument): string {
  const totalFare = formatBookingTotal(booking)
  const lines = [
    `- Booking reference: ${formatReference(booking._id)}`,
    `- Booking status: ${booking.status}`,
    `- Train: ${booking.train.trainName} (${booking.train.trainCode})`,
    `- Route: ${booking.train.origin} → ${booking.train.destination}`,
    `- Travel date: ${booking.travelDate}`,
    `- Departure / arrival: ${booking.train.departureTime} → ${booking.train.arrivalTime} (Asia/Dhaka)`,
    `- Seats: ${booking.seatCount}${booking.seatNumbers.length > 0 ? ` (${booking.seatNumbers.join(", ")})` : ""}`,
  ]

  if (totalFare !== null) {
    lines.push(`- Total fare: ${formatBdt(totalFare)} BDT`)
  }

  lines.push(
    `- Payment transaction id: ${
      booking.tranId?.trim() ? booking.tranId : "not created yet (payment has not been initiated)"
    }`
  )
  lines.push(`- Created: ${formatDate(booking.createdAt) ?? "unknown"}`)

  return lines.join("\n")
}

/**
 * Passenger data is always scoped to `passengerUserId`. When the message asks
 * for a confirmation, a paid booking is preferred; otherwise the newest
 * booking is returned so an unpaid attempt is still reported honestly.
 */
async function loadPassengerBooking(
  actor: ChatActor,
  intents: readonly ChatDataIntent[],
  message: string
): Promise<BookingDocument | null> {
  const passengerUserId = toObjectId(actor.id)

  if (!passengerUserId) {
    return null
  }

  const sort = { createdAt: -1 as const, _id: -1 as const }
  const wantsConfirmation = /\b(confirm|confirmed|confirmation|paid|successful)\b/.test(
    normalizeChatText(message)
  )

  if (hasPaymentIntent(intents) && !hasBookingIntent(intents)) {
    return bookingCollection.findOne(
      {
        passengerUserId,
        tranId: { $type: "string", $ne: "" },
      } as Filter<BookingDocument>,
      { sort }
    )
  }

  if (wantsConfirmation) {
    const paid = await bookingCollection.findOne(
      { passengerUserId, status: "PAID" },
      { sort }
    )

    if (paid) {
      return paid
    }
  }

  return bookingCollection.findOne({ passengerUserId }, { sort })
}

async function buildPassengerContext(
  actor: ChatActor,
  intents: readonly ChatDataIntent[],
  message: string
): Promise<string> {
  const booking = await loadPassengerBooking(actor, intents, message)

  if (!booking) {
    return [
      "## Live account data (signed-in passenger)",
      "- This passenger has no matching booking on record.",
    ].join("\n")
  }

  return [
    "## Live account data (signed-in passenger)",
    formatBookingBlock(booking),
  ].join("\n")
}

async function loadLatestPayment(): Promise<Payment | null> {
  return paymentCollection.findOne({}, { sort: { createdAt: -1, _id: -1 } })
}

async function loadLatestBookingWithTranId(): Promise<BookingDocument | null> {
  return bookingCollection.findOne(
    { tranId: { $type: "string", $ne: "" } } as Filter<BookingDocument>,
    { sort: { createdAt: -1, _id: -1 } }
  )
}

function formatPaymentBlock(payment: Payment): string {
  const amountMinor = payment.amount?.amountMinor
  const createdAt = formatDate(payment.createdAt) ?? formatDate(payment.receivedAt)
  const validatedAt = formatDate(payment.providerValidation?.validatedAt)
  const lines = [
    `- Payment transaction id: ${payment.providerTransactionId}`,
    `- Payment status: ${payment.status}`,
    `- Provider: ${payment.provider}`,
  ]

  if (typeof amountMinor === "number" && Number.isFinite(amountMinor)) {
    lines.push(`- Amount: ${formatBdt(amountMinor / 100)} BDT`)
  }

  lines.push(`- Booking reference: ${formatReference(payment.bookingId)}`)

  if (createdAt) {
    lines.push(`- Created: ${createdAt}`)
  }

  if (payment.providerValidation?.valId) {
    lines.push(`- Provider validation id: ${payment.providerValidation.valId}`)
  }

  if (validatedAt) {
    lines.push(`- Validated at: ${validatedAt}`)
  }

  return lines.join("\n")
}

/**
 * Staff access is intentionally narrow: only the latest payment transaction,
 * never individual passenger records. Older rows may still live on the booking
 * document, so fall back to the newest booking that carries a `tranId`.
 */
async function buildStaffContext(
  intents: readonly ChatDataIntent[]
): Promise<string> {
  if (!hasPaymentIntent(intents)) {
    return [
      "## Live account data (staff role)",
      "- Access limitation: this signed-in user has the staff role. Staff chat may look up payment transactions only.",
      "- Passenger booking records cannot be queried from staff chat. Do not say \"no bookings were found\"; tell the user that booking details are not available to staff chat and offer the last payment transaction instead.",
    ].join("\n")
  }

  const payment = await loadLatestPayment()

  if (payment) {
    return [
      "## Live account data (staff, system-wide)",
      formatPaymentBlock(payment),
    ].join("\n")
  }

  const booking = await loadLatestBookingWithTranId()

  if (booking) {
    return [
      "## Live account data (staff, system-wide)",
      "- No separate payment record exists yet; the latest booking transaction is shown.",
      formatBookingBlock(booking),
    ].join("\n")
  }

  return [
    "## Live account data (staff, system-wide)",
    "- No payment transactions have been recorded yet.",
  ].join("\n")
}

/**
 * Builds the authoritative data block for this turn. Returns `null` when the
 * message is not an explicit data request, so ordinary FAQ/policy answers are
 * unaffected. A passenger can only ever see their own booking; staff can only
 * see the latest payment transaction.
 */
export async function buildChatDataContext(
  actor: ChatActor,
  message: string
): Promise<string | null> {
  const intents = detectChatDataIntents(message)

  if (intents.length === 0) {
    return null
  }

  if (actor.role === "passenger") {
    return buildPassengerContext(actor, intents, message)
  }

  return buildStaffContext(intents)
}
