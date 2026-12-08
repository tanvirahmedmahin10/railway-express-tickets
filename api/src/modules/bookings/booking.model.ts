import { ObjectId } from "mongodb"

import { db } from "../../config/db.ts"

/**
 * A booking starts life as `UNPAID` when the passenger submits their details.
 * Payment integration can later move it to `PAID` (or a terminal
 * `CANCELLED` / `FAILED` state).
 *
 * The status is always assigned by the server; clients cannot choose it.
 */
export const BOOKING_STATUSES = [
  "UNPAID",
  "PAID",
  "CANCELLED",
  "FAILED",
] as const

export type BookingStatus = (typeof BOOKING_STATUSES)[number]

export function isBookingStatus(value: unknown): value is BookingStatus {
  return (
    typeof value === "string" &&
    (BOOKING_STATUSES as readonly string[]).includes(value)
  )
}

/** Immutable snapshot of the train at the time the booking was created. */
export interface BookingTrainSnapshot {
  trainId: ObjectId
  trainCode: string
  trainName: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
}

/** One named passenger per selected seat. */
export interface BookingPassenger {
  name: string
  seatNumber: number
}

/** Buyer details frozen at booking time. */
export interface BookingCustomer {
  name: string
  email: string
}

export interface BookingPricing {
  currency: "BDT"
  /** Integer BDT fare per seat, frozen from the train at booking time. */
  unitFareBdt?: number | null
  /** Integer BDT total (`unitFareBdt * seatCount`). */
  totalFareBdt: number | null
}

export interface BookingDocument {
  _id: ObjectId
  passengerUserId: ObjectId
  channel: "ONLINE"
  status: BookingStatus
  tranId?: string | null
  customer: BookingCustomer
  train: BookingTrainSnapshot
  /** Boarding date in Asia/Dhaka (`YYYY-MM-DD`). */
  travelDate: string
  seatNumbers: number[]
  seatCount: number
  passengers: BookingPassenger[]
  pricing: BookingPricing
  createdAt: Date
  updatedAt: Date
}

export const bookingCollection = db.collection<BookingDocument>("bookings")
