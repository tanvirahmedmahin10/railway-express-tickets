export type BookingStatus = "UNPAID" | "PAID" | "CANCELLED" | "FAILED"

export type BookingPassenger = {
  name: string
  seatNumber: number
}

export type BookingTrainSnapshot = {
  trainId: string
  trainCode: string
  trainName: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
}

export type BookingRecord = {
  id: string
  status: BookingStatus
  channel: "ONLINE"
  tranId: string | null
  customer: {
    name: string
    email: string
  }
  train: BookingTrainSnapshot
  travelDate: string
  seatNumbers: number[]
  seatCount: number
  passengers: BookingPassenger[]
  pricing: {
    currency: "BDT"
    unitFareBdt?: number | null
    totalFareBdt: number | null
  }
  createdAt: string
  updatedAt: string
}

export type BookingPagination = {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
  hasPrevPage: boolean
  hasNextPage: boolean
}

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  UNPAID: "Unpaid",
  PAID: "Paid",
  CANCELLED: "Cancelled",
  FAILED: "Failed",
}

const BOOKING_TIME_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

export function formatBookingTimestamp(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "—"
    : BOOKING_TIME_FORMATTER.format(date)
}

export function formatFareBdt(amount: number | null) {
  if (amount === null || !Number.isFinite(amount)) {
    return "Calculated at payment"
  }

  return `৳ ${amount.toLocaleString("en-US")} BDT`
}
