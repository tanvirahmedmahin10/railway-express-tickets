import { ObjectId, type Filter } from "mongodb"

import { trainCollection } from "../train/train.model.ts"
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
    totalFareBdt: number | null
  }
  createdAt: string
  updatedAt: string
}

export interface ListBookingsResult {
  bookings: BookingDTO[]
  totalItems: number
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
  return {
    id: booking._id.toHexString(),
    status: booking.status,
    channel: booking.channel,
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
      totalFareBdt: booking.pricing.totalFareBdt,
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
      totalFareBdt: input.totalFareBdt,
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
