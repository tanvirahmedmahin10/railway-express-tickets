import type { Request, Response } from "express"
import { ObjectId } from "mongodb"

import { isBookingStatus, type BookingPassenger, type BookingStatus } from "./booking.model.ts"
import {
  BookingError,
  createBooking,
  deleteBooking,
  getBookingById,
  initiateBookingPayment,
  listAllBookings,
  listBookings,
  listBookingsByTrainId,
  type BookingActor,
  type CreateBookingInput,
} from "./booking.service.ts"

const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100
const MAX_SEATS = 100

const LOCAL_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

type Body = Record<string, unknown>

function toPositiveInt(value: unknown, fallback: number) {
  if (typeof value !== "string") {
    return fallback
  }

  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

function readActor(res: Response): BookingActor {
  const user = res.locals.user as
    | {
        id?: unknown
        name?: unknown
        email?: unknown
      }
    | undefined

  return {
    id: typeof user?.id === "string" ? user.id : String(user?.id ?? ""),
    name: typeof user?.name === "string" ? user.name : "",
    email: typeof user?.email === "string" ? user.email : "",
  }
}

function readBookingId(req: Request): string | null {
  const raw = req.params.bookingId
  const value = Array.isArray(raw) ? raw[0] : raw

  return typeof value === "string" && ObjectId.isValid(value) ? value : null
}

function readTrainId(req: Request): string | null {
  const raw = req.params.trainId
  const value = Array.isArray(raw) ? raw[0] : raw

  return typeof value === "string" && ObjectId.isValid(value) ? value : null
}

function readStatus(value: unknown): BookingStatus | null {
  return isBookingStatus(value) ? value : null
}

/** Rejects e.g. `2026-02-30`, which `new Date()` would silently roll over. */
function isRealLocalDate(value: string): boolean {
  if (!LOCAL_DATE_PATTERN.test(value)) {
    return false
  }

  const parsed = new Date(`${value}T00:00:00.000Z`)
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  )
}

function parseSeatNumbers(value: unknown): number[] | string {
  if (!Array.isArray(value) || value.length === 0) {
    return "Select at least one seat."
  }

  if (value.length > MAX_SEATS) {
    return `A booking cannot contain more than ${MAX_SEATS} seats.`
  }

  const seats: number[] = []
  const seen = new Set<number>()

  for (const entry of value) {
    if (
      typeof entry !== "number" ||
      !Number.isInteger(entry) ||
      entry < 1 ||
      entry > MAX_SEATS
    ) {
      return `Seat numbers must be whole numbers from 1 to ${MAX_SEATS}.`
    }

    if (seen.has(entry)) {
      return `Seat ${entry} was selected more than once.`
    }

    seen.add(entry)
    seats.push(entry)
  }

  return seats.sort((a, b) => a - b)
}

function parsePassengers(
  value: unknown,
  seatNumbers: number[]
): BookingPassenger[] | string {
  if (!Array.isArray(value) || value.length !== seatNumbers.length) {
    return "Provide exactly one passenger for each selected seat."
  }

  const allowedSeats = new Set(seatNumbers)
  const usedSeats = new Set<number>()
  const passengers: BookingPassenger[] = []

  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) {
      return "Each passenger must include a name and a seat number."
    }

    const record = entry as Record<string, unknown>
    const name = typeof record.name === "string" ? record.name.trim() : ""
    const seatNumber = Number(record.seatNumber)

    if (name.length < 2 || name.length > 100) {
      return "Each passenger name must be between 2 and 100 characters."
    }

    if (!Number.isInteger(seatNumber) || !allowedSeats.has(seatNumber)) {
      return "Passenger seat numbers must match the selected seats."
    }

    if (usedSeats.has(seatNumber)) {
      return `Seat ${seatNumber} was assigned to more than one passenger.`
    }

    usedSeats.add(seatNumber)
    passengers.push({ name, seatNumber })
  }

  return passengers
}

function parseCreate(body: Body): { value: CreateBookingInput } | { error: string } {
  const trainId = typeof body.trainId === "string" ? body.trainId.trim() : ""

  if (!ObjectId.isValid(trainId)) {
    return { error: "Train id must be a valid ObjectId." }
  }

  const travelDate =
    typeof body.travelDate === "string" ? body.travelDate.trim() : ""

  if (!isRealLocalDate(travelDate)) {
    return { error: "Travel date must be a valid YYYY-MM-DD date." }
  }

  const seats = parseSeatNumbers(body.seatNumbers)

  if (typeof seats === "string") {
    return { error: seats }
  }

  const passengers = parsePassengers(body.passengers, seats)

  if (typeof passengers === "string") {
    return { error: passengers }
  }

  let totalFareBdt: number | null = null

  if (
    body.totalFareBdt !== undefined &&
    body.totalFareBdt !== null &&
    body.totalFareBdt !== ""
  ) {
    const parsed = Number(body.totalFareBdt)

    if (!Number.isInteger(parsed) || parsed < 1) {
      return { error: "Total fare must be a whole number of BDT." }
    }

    totalFareBdt = parsed
  }

  return {
    value: {
      trainId,
      travelDate,
      seatNumbers: seats,
      passengers,
      totalFareBdt,
    },
  }
}

function sendValidationError(res: Response, message: string) {
  res.status(400).json({
    error: {
      code: "VALIDATION_ERROR",
      message,
    },
  })
}

function sendInternalError(res: Response, message: string) {
  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message,
    },
  })
}

function sendBookingError(res: Response, error: BookingError) {
  res.status(error.status).json({
    error: {
      code: error.code,
      message: error.message,
    },
  })
}

/**
 * `POST /api/v1/bookings`
 *
 * Saves an online booking submitted by the signed-in passenger. The booking
 * is always created with `status: "UNPAID"`; no seats are allocated and no
 * payment gateway call is made yet.
 */
export async function createBookingHandler(req: Request, res: Response) {
  const parsed = parseCreate((req.body ?? {}) as Body)

  if ("error" in parsed) {
    sendValidationError(res, parsed.error)
    return
  }

  try {
    const booking = await createBooking(parsed.value, readActor(res))
    res.status(201).json({ data: booking })
  } catch (error) {
    if (error instanceof BookingError) {
      sendBookingError(res, error)
      return
    }

    sendInternalError(res, "Could not save the booking.")
  }
}

/** `GET /api/v1/bookings` — the signed-in passenger's own bookings. */
export async function listBookingsHandler(req: Request, res: Response) {
  const page = Math.min(toPositiveInt(req.query.page, 1), 10_000)
  const limit = Math.min(
    toPositiveInt(req.query.limit, DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE
  )

  let status: BookingStatus | undefined

  if (req.query.status !== undefined) {
    const parsedStatus = readStatus(req.query.status)

    if (!parsedStatus) {
      sendValidationError(
        res,
        'Status must be "UNPAID", "PAID", "CANCELLED", or "FAILED".'
      )
      return
    }

    status = parsedStatus
  }

  try {
    const { bookings, totalItems } = await listBookings({
      actor: readActor(res),
      page,
      limit,
      status,
    })
    const totalPages = Math.ceil(totalItems / limit)

    res.json({
      data: bookings,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
        hasPrevPage: page > 1,
        hasNextPage: page < totalPages,
      },
    })
  } catch (error) {
    if (error instanceof BookingError) {
      sendBookingError(res, error)
      return
    }

    sendInternalError(res, "Could not load bookings.")
  }
}

/** `GET /api/v1/bookings/train/:trainId` — staff view of a train's bookings. */
export async function listTrainBookingsHandler(req: Request, res: Response) {
  const trainId = readTrainId(req)

  if (!trainId) {
    sendValidationError(res, "Train id must be a valid ObjectId.")
    return
  }

  const page = Math.min(toPositiveInt(req.query.page, 1), 10_000)
  const limit = Math.min(
    toPositiveInt(req.query.limit, DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE
  )

  try {
    const { bookings, totalItems } = await listBookingsByTrainId({
      trainId,
      page,
      limit,
    })
    const totalPages = Math.ceil(totalItems / limit)

    res.json({
      data: bookings,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
        hasPrevPage: page > 1,
        hasNextPage: page < totalPages,
      },
    })
  } catch {
    sendInternalError(res, "Could not load bookings for this train.")
  }
}

/**
 * `GET /api/v1/bookings/all` — operator/admin view of the booking ledger.
 *
 * Accepts `page` (default 1) and `pageSize` (default 20, max 100) and returns
 * the standard `{ data, pagination }` envelope.
 */
export async function listAllBookingsHandler(req: Request, res: Response) {
  const page = Math.min(toPositiveInt(req.query.page, 1), 10_000)
  const pageSize = Math.min(
    toPositiveInt(req.query.pageSize, DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE
  )

  try {
    const { bookings, pagination } = await listAllBookings({ page, pageSize })
    res.json({ data: bookings, pagination })
  } catch {
    sendInternalError(res, "Could not load bookings.")
  }
}

/** `GET /api/v1/bookings/:bookingId` — scoped to the signed-in passenger. */
export async function getBookingHandler(req: Request, res: Response) {
  const bookingId = readBookingId(req)

  if (!bookingId) {
    sendValidationError(res, "Booking id must be a valid ObjectId.")
    return
  }

  try {
    const booking = await getBookingById(bookingId, readActor(res))

    if (!booking) {
      res.status(404).json({
        error: {
          code: "NOT_FOUND",
          message: "No booking exists with that id.",
        },
      })
      return
    }

    res.json({ data: booking })
  } catch (error) {
    if (error instanceof BookingError) {
      sendBookingError(res, error)
      return
    }

    sendInternalError(res, "Could not load the booking.")
  }
}

/** `DELETE /api/v1/bookings/:bookingId` — deletes an unpaid/non-paid booking. */
export async function deleteBookingHandler(req: Request, res: Response) {
  const bookingId = readBookingId(req)

  if (!bookingId) {
    sendValidationError(res, "Booking id must be a valid ObjectId.")
    return
  }

  try {
    const deleted = await deleteBooking(bookingId, readActor(res))

    if (!deleted) {
      res.status(404).json({
        error: {
          code: "NOT_FOUND",
          message: "No booking exists with that id.",
        },
      })
      return
    }

    res.json({ data: { id: bookingId } })
  } catch (error) {
    if (error instanceof BookingError) {
      sendBookingError(res, error)
      return
    }

    sendInternalError(res, "Could not delete the booking.")
  }
}

/** `POST /api/v1/bookings/:bookingId/pay` — starts an SSLCommerz Sandbox session. */
export async function payBookingHandler(req: Request, res: Response) {
  const bookingId = readBookingId(req)

  if (!bookingId) {
    sendValidationError(res, "Booking id must be a valid ObjectId.")
    return
  }

  try {
    const paymentSession = await initiateBookingPayment(
      bookingId,
      readActor(res)
    )

    res.json({ data: paymentSession })
  } catch (error) {
    if (error instanceof BookingError) {
      sendBookingError(res, error)
      return
    }

    sendInternalError(res, "Could not start payment for this booking.")
  }
}
