import { randomBytes } from "node:crypto"
import { ObjectId, type Filter } from "mongodb"

import { trainCollection } from "../train/train.model.ts"
import { normalizeStoredFareBdt } from "../train/train.service.ts"
import {
  bookingCollection,
  type BookingDocument,
  type BookingPassenger,
  type BookingStatus,
} from "./booking.model.ts"

/** Authenticated account creating or reading a booking. */
export interface BookingActor {
  id: string
  name: string
  email: string
}

export interface CreateBookingInput {
  trainId: string
  travelDate: string
  seatNumbers: number[]
  passengers: BookingPassenger[]
  totalFareBdt: number | null
}

export interface BookingTrainDTO {
  trainId: string
  trainCode: string
  trainName: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
}

export interface BookingDTO {
  id: string
  status: BookingStatus
  channel: "ONLINE"
  tranId: string | null
  customer: {
    name: string
    email: string
  }
  train: BookingTrainDTO
  travelDate: string
  seatNumbers: number[]
  seatCount: number
  passengers: BookingPassenger[]
  pricing: {
    currency: "BDT"
    unitFareBdt: number
    totalFareBdt: number
  }
  createdAt: string
  updatedAt: string
}

export interface InitiateBookingPaymentResult {
  bookingId: string
  tranId: string
  amountBdt: number
  gatewayUrl: string
}

export interface ListBookingsResult {
  bookings: BookingDTO[]
  totalItems: number
}

export interface ListTrainBookingsResult {
  bookings: BookingDTO[]
  totalItems: number
}

/** Metadata returned alongside the staff booking ledger. */
export interface BookingPagination {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
  hasPrevPage: boolean
  hasNextPage: boolean
}

export interface ListAllBookingsResult {
  bookings: BookingDTO[]
  pagination: BookingPagination
}

/**
 * Business-rule failure raised by the service layer. The controller maps
 * `status` / `code` straight into the standard error envelope.
 */
export class BookingError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = "BookingError"
    this.status = status
    this.code = code
  }
}

let indexesPromise: Promise<void> | null = null

/**
 * Creates the indexes used by the passenger booking history. Mirrors the
 * train module so `npm run init-indexes` and runtime calls converge.
 */
export function ensureBookingIndexes(): Promise<void> {
  if (!indexesPromise) {
    indexesPromise = Promise.all([
      bookingCollection.createIndex(
        { passengerUserId: 1, createdAt: -1 },
        { name: "passenger_created" }
      ),
      bookingCollection.createIndex(
        { status: 1, createdAt: -1 },
        { name: "status_created" }
      ),
    ])
      .then(() => undefined)
      .catch((error: unknown) => {
        indexesPromise = null
        throw error
      })
  }

  return indexesPromise
}

function toBookingDTO(booking: BookingDocument): BookingDTO {
  const unitFareBdt =
    typeof booking.pricing.unitFareBdt === "number" &&
    Number.isInteger(booking.pricing.unitFareBdt) &&
    booking.pricing.unitFareBdt >= 1
      ? booking.pricing.unitFareBdt
      : typeof booking.pricing.totalFareBdt === "number" &&
          booking.pricing.totalFareBdt >= 1 &&
          booking.seatCount > 0
        ? Math.round(booking.pricing.totalFareBdt / booking.seatCount)
        : DEFAULT_FALLBACK_UNIT_FARE_BDT

  const totalFareBdt =
    typeof booking.pricing.totalFareBdt === "number" &&
    Number.isInteger(booking.pricing.totalFareBdt) &&
    booking.pricing.totalFareBdt >= 1
      ? booking.pricing.totalFareBdt
      : unitFareBdt * booking.seatCount

  return {
    id: booking._id.toHexString(),
    status: booking.status,
    channel: booking.channel,
    tranId: booking.tranId ?? null,
    customer: {
      name: booking.customer.name,
      email: booking.customer.email,
    },
    train: {
      trainId: booking.train.trainId.toHexString(),
      trainCode: booking.train.trainCode,
      trainName: booking.train.trainName,
      origin: booking.train.origin,
      destination: booking.train.destination,
      departureTime: booking.train.departureTime,
      arrivalTime: booking.train.arrivalTime,
    },
    travelDate: booking.travelDate,
    seatNumbers: booking.seatNumbers,
    seatCount: booking.seatCount,
    passengers: booking.passengers.map((passenger) => ({
      name: passenger.name,
      seatNumber: passenger.seatNumber,
    })),
    pricing: {
      currency: booking.pricing.currency,
      unitFareBdt,
      totalFareBdt,
    },
    createdAt: booking.createdAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
  }
}

function assertActorId(actor: BookingActor): ObjectId {
  if (!ObjectId.isValid(actor.id)) {
    throw new BookingError(
      401,
      "UNAUTHORIZED",
      "Could not resolve the signed-in account."
    )
  }

  return new ObjectId(actor.id)
}

export async function createBooking(
  input: CreateBookingInput,
  actor: BookingActor
): Promise<BookingDTO> {
  await ensureBookingIndexes()

  const passengerUserId = assertActorId(actor)

  const train = await trainCollection.findOne({
    _id: new ObjectId(input.trainId),
  })

  if (!train) {
    throw new BookingError(404, "NOT_FOUND", "No train exists with that id.")
  }

  if (train.status !== "ACTIVE") {
    throw new BookingError(
      422,
      "DOMAIN_RULE_VIOLATION",
      "This train is inactive and cannot accept new bookings."
    )
  }

  const outOfRangeSeat = input.seatNumbers.find(
    (seatNumber) => seatNumber > train.seatCapacity
  )

  if (outOfRangeSeat !== undefined) {
    throw new BookingError(
      422,
      "DOMAIN_RULE_VIOLATION",
      `Seat ${outOfRangeSeat} is outside this train's 1-${train.seatCapacity} seat range.`
    )
  }

  const now = new Date()
  const unitFareBdt = normalizeStoredFareBdt(train.fareBdt)
  const totalFareBdt = unitFareBdt * input.seatNumbers.length
  const booking: BookingDocument = {
    _id: new ObjectId(),
    passengerUserId,
    channel: "ONLINE",
    // New bookings are always saved unpaid, regardless of the request body.
    status: "UNPAID",
    customer: {
      name: actor.name.trim() || actor.email,
      email: actor.email,
    },
    train: {
      trainId: train._id,
      trainCode: train.code,
      trainName: train.name,
      origin: train.origin,
      destination: train.destination,
      departureTime: train.departureTime,
      arrivalTime: train.arrivalTime,
    },
    travelDate: input.travelDate,
    seatNumbers: [...input.seatNumbers].sort((a, b) => a - b),
    seatCount: input.seatNumbers.length,
    passengers: [...input.passengers].sort(
      (a, b) => a.seatNumber - b.seatNumber
    ),
    pricing: {
      currency: "BDT",
      unitFareBdt,
      totalFareBdt,
    },
    createdAt: now,
    updatedAt: now,
  }

  await bookingCollection.insertOne(booking)

  return toBookingDTO(booking)
}

export async function listBookings({
  actor,
  page,
  limit,
  status,
}: {
  actor: BookingActor
  page: number
  limit: number
  status?: BookingStatus
}): Promise<ListBookingsResult> {
  await ensureBookingIndexes()

  const filter: Filter<BookingDocument> = {
    passengerUserId: assertActorId(actor),
  }

  if (status) {
    filter.status = status
  }

  const [bookings, totalItems] = await Promise.all([
    bookingCollection
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    bookingCollection.countDocuments(filter),
  ])

  return {
    bookings: bookings.map((booking) => toBookingDTO(booking)),
    totalItems,
  }
}

/** Loads every booking recorded against one train, newest first. */
export async function listBookingsByTrainId({
  trainId,
  page,
  limit,
}: {
  trainId: string
  page: number
  limit: number
}): Promise<ListTrainBookingsResult> {
  await ensureBookingIndexes()

  const filter: Filter<BookingDocument> = {
    "train.trainId": new ObjectId(trainId),
  }

  const [bookings, totalItems] = await Promise.all([
    bookingCollection
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    bookingCollection.countDocuments(filter),
  ])

  return {
    bookings: bookings.map((booking) => toBookingDTO(booking)),
    totalItems,
  }
}

/**
 * Loads one page of the system-wide booking ledger, newest first.
 *
 * Staff-only (operator/admin). The page/pagination metadata is returned so the
 * operator and admin pages can wire pagination controls later; the UI does not
 * render them yet.
 */
export async function listAllBookings({
  page,
  pageSize,
}: {
  page: number
  pageSize: number
}): Promise<ListAllBookingsResult> {
  const [bookings, totalItems] = await Promise.all([
    bookingCollection
      .find({})
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .toArray(),
    bookingCollection.countDocuments({}),
  ])

  const totalPages = Math.ceil(totalItems / pageSize)

  return {
    bookings: bookings.map((booking) => toBookingDTO(booking)),
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages,
      hasPrevPage: page > 1,
      hasNextPage: page < totalPages,
    },
  }
}

export async function getBookingById(
  bookingId: string,
  actor: BookingActor
): Promise<BookingDTO | null> {
  const booking = await bookingCollection.findOne({
    _id: new ObjectId(bookingId),
    passengerUserId: assertActorId(actor),
  })

  return booking ? toBookingDTO(booking) : null
}

export async function deleteBooking(
  bookingId: string,
  actor: BookingActor
): Promise<boolean> {
  await ensureBookingIndexes()

  const passengerUserId = assertActorId(actor)
  const _id = new ObjectId(bookingId)

  const existing = await bookingCollection.findOne({ _id, passengerUserId })

  if (!existing) {
    return false
  }

  if (existing.status === "PAID") {
    throw new BookingError(
      422,
      "DOMAIN_RULE_VIOLATION",
      "Paid bookings are final and cannot be deleted."
    )
  }

  const result = await bookingCollection.deleteOne({ _id, passengerUserId })
  return result.deletedCount > 0
}

export const DEFAULT_FALLBACK_UNIT_FARE_BDT = 500

export async function initiateBookingPayment(
  bookingId: string,
  actor: BookingActor
): Promise<InitiateBookingPaymentResult> {
  await ensureBookingIndexes()

  const passengerUserId = assertActorId(actor)
  const _id = new ObjectId(bookingId)
  const booking = await bookingCollection.findOne({ _id, passengerUserId })

  if (!booking) {
    throw new BookingError(404, "NOT_FOUND", "No booking exists with that id.")
  }

  if (booking.status !== "UNPAID") {
    throw new BookingError(
      422,
      "DOMAIN_RULE_VIOLATION",
      `Only unpaid bookings can be paid (current status: ${booking.status}).`
    )
  }

  const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim()
  const storePasswd = process.env.SSLCOMMERZ_STORE_PASSWD?.trim()

  if (!storeId || !storePasswd) {
    throw new BookingError(
      502,
      "PAYMENT_GATEWAY_ERROR",
      "SSLCommerz Sandbox credentials are not configured on the server."
    )
  }

  const isLive = process.env.SSLCOMMERZ_IS_LIVE === "true"
  const initEndpoint = isLive
    ? "https://securepay.sslcommerz.com/gwprocess/v4/api.php"
    : "https://sandbox.sslcommerz.com/gwprocess/v4/api.php"

  const serverUrl = (
    process.env.SERVER_URL ??
    process.env.BETTER_AUTH_URL ??
    "http://localhost:4000"
  ).replace(/\/+$/, "")

  const amountBdt =
    booking.pricing.totalFareBdt ??
    booking.seatCount * DEFAULT_FALLBACK_UNIT_FARE_BDT
  const tranId = `BRX-${Date.now()}-${randomBytes(4).toString("hex").toUpperCase()}`

  const form = new URLSearchParams({
    store_id: storeId,
    store_passwd: storePasswd,
    total_amount: String(amountBdt),
    currency: "BDT",
    tran_id: tranId,
    success_url: `${serverUrl}/api/v1/payments/sslcommerz/success`,
    fail_url: `${serverUrl}/api/v1/payments/sslcommerz/fail`,
    cancel_url: `${serverUrl}/api/v1/payments/sslcommerz/cancel`,
    ipn_url: `${serverUrl}/api/v1/payments/sslcommerz/ipn`,
    shipping_method: "NO",
    product_name: `${booking.train.trainName} (${booking.train.trainCode})`,
    product_category: "Railway Ticket",
    product_profile: "non-physical-goods",
    cus_name: booking.customer.name || "Passenger",
    cus_email: booking.customer.email || "passenger@railexpress.demo",
    cus_add1: booking.train.origin || "Dhaka",
    cus_city: booking.train.origin || "Dhaka",
    cus_country: "Bangladesh",
    cus_phone: "01700000000",
  })

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 7000)

  let gatewayUrl = ""
  try {
    const response = await fetch(initEndpoint, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: controller.signal,
    })

    const payload = (await response.json().catch(() => null)) as {
      status?: string
      GatewayPageURL?: string
      failedreason?: string
    } | null

    if (!response.ok || !payload?.GatewayPageURL) {
      throw new BookingError(
        502,
        "PAYMENT_GATEWAY_ERROR",
        payload?.failedreason ||
          "SSLCommerz Sandbox could not initialize the payment session."
      )
    }

    gatewayUrl = payload.GatewayPageURL
  } catch (error) {
    if (error instanceof BookingError) {
      throw error
    }

    throw new BookingError(
      502,
      "PAYMENT_GATEWAY_ERROR",
      "Could not reach SSLCommerz Sandbox. Please try again."
    )
  } finally {
    clearTimeout(timeout)
  }

  await bookingCollection.updateOne(
    { _id, passengerUserId },
    {
      $set: {
        tranId,
        "pricing.totalFareBdt": amountBdt,
        updatedAt: new Date(),
      },
    }
  )

  return {
    bookingId: booking._id.toHexString(),
    tranId,
    amountBdt,
    gatewayUrl,
  }
}
