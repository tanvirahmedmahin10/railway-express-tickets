export type TrainStatus = "ACTIVE" | "INACTIVE"

export type TrainSeatLayout = {
  pattern: "2+2"
  columnsPerRow: 4
  aisleAfterColumn: 2
}

export type TrainCreator = {
  userId: string
  name: string
  email: string
  role: string
}

export type TrainRecord = {
  id: string
  name: string
  code: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  seatCapacity: number
  seatLayout: TrainSeatLayout
  status: TrainStatus
  createdBy: TrainCreator
  createdAt: string
  updatedAt: string
}

export type TrainInput = {
  name: string
  code: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  seatCapacity: number
  status: TrainStatus
}

export const TRAIN_STATION_SUGGESTIONS = [
  "Dhaka",
  "Bhairab",
  "Cumilla",
  "Feni",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Cox's Bazar",
] as const

export const SEAT_LAYOUT: TrainSeatLayout = {
  pattern: "2+2",
  columnsPerRow: 4,
  aisleAfterColumn: 2,
}

export const STATUS_LABELS: Record<TrainStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
}

const TIMESTAMP_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

export function formatTrainTimestamp(value: string) {
  const date = new Date(value)

  return Number.isNaN(date.getTime()) ? "—" : TIMESTAMP_FORMATTER.format(date)
}

export function isOvernightSchedule(
  departureTime: string,
  arrivalTime: string
) {
  return Boolean(departureTime && arrivalTime && arrivalTime < departureTime)
}

export function formatTrainRoute(origin: string, destination: string) {
  if (!origin && !destination) {
    return "—"
  }

  return `${origin || "—"} → ${destination || "—"}`
}

export function formatTrainSchedule(
  departureTime: string,
  arrivalTime: string
) {
  if (!departureTime && !arrivalTime) {
    return "—"
  }

  const overnight = isOvernightSchedule(departureTime, arrivalTime)
  return `${departureTime || "—"} – ${arrivalTime || "—"}${overnight ? " (+1d)" : ""}`
}

export function trainCreatorLabel(creator: TrainCreator) {
  return creator.name || creator.email || "Unknown account"
}
