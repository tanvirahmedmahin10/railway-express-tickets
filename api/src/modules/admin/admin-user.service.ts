import { ObjectId, type Filter } from "mongodb"

import {
  BOOKING_STATUSES,
  bookingCollection,
  type BookingStatus,
} from "../bookings/booking.model.ts"
import { trainCollection, type TrainStatus } from "../train/train.model.ts"
import {
  normalizeUserRole,
  userCollection,
  type UserDocument,
  type UserRole,
} from "./admin-user.model.ts"

export interface AdminUser {
  id: string
  name: string
  email: string
  role: UserRole
  image: string | null
  banned: boolean
  emailVerified: boolean
  createdAt: string | null
}

export interface ListUsersResult {
  users: AdminUser[]
  totalItems: number
}

const USER_PROJECTION = {
  name: 1,
  email: 1,
  role: 1,
  image: 1,
  banned: 1,
  emailVerified: 1,
  createdAt: 1,
} as const

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function toAdminUser(user: UserDocument): AdminUser {
  return {
    id: user._id.toHexString(),
    name: user.name ?? "",
    email: user.email ?? "",
    role: normalizeUserRole(user.role),
    image: user.image ?? null,
    banned: user.banned === true,
    emailVerified: user.emailVerified === true,
    createdAt:
      user.createdAt instanceof Date ? user.createdAt.toISOString() : null,
  }
}

export async function listUsers({
  search,
  page,
  limit,
}: {
  search: string
  page: number
  limit: number
}): Promise<ListUsersResult> {
  const filter: Filter<UserDocument> = {}
  const term = search.trim()

  if (term) {
    const pattern = new RegExp(escapeRegExp(term), "i")
    filter.$or = [{ name: pattern }, { email: pattern }]
  }

  const [users, totalItems] = await Promise.all([
    userCollection
      .find(filter, { projection: USER_PROJECTION })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    userCollection.countDocuments(filter),
  ])

  return {
    users: users.map((user) => toAdminUser(user)),
    totalItems,
  }
}

export async function updateUserRole(
  userId: string,
  role: UserRole
): Promise<AdminUser | null> {
  if (!ObjectId.isValid(userId)) {
    return null
  }

  const user = await userCollection.findOneAndUpdate(
    { _id: new ObjectId(userId) },
    { $set: { role, updatedAt: new Date() } },
    { returnDocument: "after", projection: USER_PROJECTION }
  )

  return user ? toAdminUser(user) : null
}

/* -------------------------------------------------------------------------- */
/*                          Admin overview dashboard                          */
/* -------------------------------------------------------------------------- */

const DHAKA_TIME_ZONE = "Asia/Dhaka"

/**
 * Read-only KPI window. `salesTrend` covers the last N days of *booking*
 * activity, while `upcoming` looks forward at *travel* dates.
 */
const UPCOMING_WINDOW_DAYS = 7

export interface DashboardStatusSlice {
  status: BookingStatus
  bookings: number
  seats: number
  revenueBdt: number
}

export interface DashboardSalesPoint {
  date: string
  bookings: number
  seats: number
  revenueBdt: number
}

export interface DashboardTopTrain {
  trainId: string
  trainCode: string
  trainName: string
  bookings: number
  seats: number
  revenueBdt: number
}

export interface DashboardUpcomingDay {
  travelDate: string
  bookings: number
  seats: number
}

export interface DashboardUpcomingDeparture {
  travelDate: string
  trainId: string
  trainCode: string
  trainName: string
  bookings: number
  seats: number
}

export interface DashboardOverview {
  range: {
    days: number
    fromDate: string
    toDate: string
    upcomingWindowDays: number
  }
  kpis: {
    totalBookings: number
    paidBookings: number
    unpaidBookings: number
    cancelledBookings: number
    failedBookings: number
    seatsSold: number
    revenueBdt: number
    averageBookingValueBdt: number
    conversionRatePct: number
    upcomingSeats: number
    upcomingDepartures: number
    activeTrains: number
    inactiveTrains: number
  }
  statusMix: DashboardStatusSlice[]
  salesTrend: DashboardSalesPoint[]
  topTrains: DashboardTopTrain[]
  upcomingDays: DashboardUpcomingDay[]
  upcoming: DashboardUpcomingDeparture[]
  users: {
    total: number
    passenger: number
    operator: number
    admin: number
    banned: number
  }
}

interface StatusRow {
  _id: BookingStatus
  bookings: number
  seats: number
  revenueBdt: number
}

interface TrendRow {
  _id: string
  bookings: number
  seats: number
  revenueBdt: number
}

interface TopTrainRow {
  _id: ObjectId
  trainCode: string
  trainName: string
  bookings: number
  seats: number
  revenueBdt: number
}

interface UpcomingRow {
  _id: { travelDate: string; trainId: ObjectId }
  trainCode: string
  trainName: string
  bookings: number
  seats: number
}

interface FleetRow {
  _id: TrainStatus
  count: number
}

interface RoleRow {
  _id: { role: string | null; banned: boolean | null }
  count: number
}

/** `YYYY-MM-DD` for the Asia/Dhaka wall clock. */
function dhakaDateString(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: DHAKA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
}

/** Shifts a `YYYY-MM-DD` string by whole days without timezone drift. */
function shiftDateString(value: string, days: number): string {
  const [year, month, day] = value.split("-").map(Number)
  const shifted = new Date(Date.UTC(year, month - 1, day))
  shifted.setUTCDate(shifted.getUTCDate() + days)
  return shifted.toISOString().slice(0, 10)
}

let dashboardIndexesPromise: Promise<void> | null = null

/**
 * Indexes used by the overview aggregations. Mirrors `ensureBookingIndexes`
 * so `npm run init-indexes` and the first dashboard request converge.
 */
export function ensureDashboardIndexes(): Promise<void> {
  if (!dashboardIndexesPromise) {
    dashboardIndexesPromise = Promise.all([
      bookingCollection.createIndex(
        { "train.trainId": 1, status: 1, createdAt: -1 },
        { name: "train_status_created" }
      ),
      bookingCollection.createIndex(
        { travelDate: 1, status: 1 },
        { name: "travel_date_status" }
      ),
    ])
      .then(() => undefined)
      .catch((error: unknown) => {
        dashboardIndexesPromise = null
        throw error
      })
  }

  return dashboardIndexesPromise
}

export async function getDashboardOverview({
  days,
  topN,
  now = new Date(),
}: {
  days: number
  topN: number
  now?: Date
}): Promise<DashboardOverview> {
  await ensureDashboardIndexes()

  const toDate = dhakaDateString(now)
  const fromDate = shiftDateString(toDate, -(days - 1))
  // Dhaka is a fixed UTC+6 offset, so the window start is unambiguous.
  const windowStart = new Date(`${fromDate}T00:00:00+06:00`)
  const upcomingUntil = shiftDateString(toDate, UPCOMING_WINDOW_DAYS - 1)

  const [statusRows, trendRows, topTrainRows, upcomingRows, fleetRows, roleRows] =
    await Promise.all([
      // 1. Every booking grouped by status: feeds KPIs and the status mix.
      bookingCollection
        .aggregate<StatusRow>([
          {
            $group: {
              _id: "$status",
              bookings: { $sum: 1 },
              seats: { $sum: { $ifNull: ["$seatCount", 0] } },
              revenueBdt: { $sum: { $ifNull: ["$pricing.totalFareBdt", 0] } },
            },
          },
        ])
        .toArray(),

      // 2. Paid revenue per booking day, Asia/Dhaka calendar days.
      bookingCollection
        .aggregate<TrendRow>([
          { $match: { status: "PAID", createdAt: { $gte: windowStart } } },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$createdAt",
                  timezone: DHAKA_TIME_ZONE,
                },
              },
              bookings: { $sum: 1 },
              seats: { $sum: { $ifNull: ["$seatCount", 0] } },
              revenueBdt: { $sum: { $ifNull: ["$pricing.totalFareBdt", 0] } },
            },
          },
          { $sort: { _id: 1 } },
        ])
        .toArray(),

      // 3. Best-performing trains. The train snapshot means no $lookup.
      bookingCollection
        .aggregate<TopTrainRow>([
          { $match: { status: "PAID" } },
          {
            $group: {
              _id: "$train.trainId",
              trainCode: { $first: "$train.trainCode" },
              trainName: { $first: "$train.trainName" },
              bookings: { $sum: 1 },
              seats: { $sum: { $ifNull: ["$seatCount", 0] } },
              revenueBdt: { $sum: { $ifNull: ["$pricing.totalFareBdt", 0] } },
            },
          },
          { $sort: { revenueBdt: -1, seats: -1 } },
          { $limit: topN },
        ])
        .toArray(),

      // 4. Near-term demand per train and boarding date.
      bookingCollection
        .aggregate<UpcomingRow>([
          {
            $match: {
              status: { $in: ["PAID", "UNPAID"] },
              travelDate: { $gte: toDate, $lte: upcomingUntil },
            },
          },
          {
            $group: {
              _id: { travelDate: "$travelDate", trainId: "$train.trainId" },
              trainCode: { $first: "$train.trainCode" },
              trainName: { $first: "$train.trainName" },
              bookings: { $sum: 1 },
              seats: { $sum: { $ifNull: ["$seatCount", 0] } },
            },
          },
          { $sort: { "_id.travelDate": 1, seats: -1 } },
        ])
        .toArray(),

      // 5. Fleet status counts.
      trainCollection
        .aggregate<FleetRow>([
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ])
        .toArray(),

      // 6. Account counts by role, plus a standalone banned tally.
      userCollection
        .aggregate<RoleRow>([
          {
            $group: {
              _id: { role: "$role", banned: "$banned" },
              count: { $sum: 1 },
            },
          },
        ])
        .toArray(),
    ])

  const statusTotals = new Map<BookingStatus, StatusRow>(
    statusRows.map((row): [BookingStatus, StatusRow] => [row._id, row])
  )
  const emptyStatus: StatusRow = {
    _id: "PAID",
    bookings: 0,
    seats: 0,
    revenueBdt: 0,
  }

  const statusMix: DashboardStatusSlice[] = BOOKING_STATUSES.map((status) => {
    const row = statusTotals.get(status) ?? emptyStatus
    return {
      status,
      bookings: row.bookings,
      seats: row.seats,
      revenueBdt: row.revenueBdt,
    }
  })

  const paid = statusTotals.get("PAID") ?? emptyStatus
  const totalBookings = statusMix.reduce((sum, row) => sum + row.bookings, 0)

  const trendByDate = new Map<string, TrendRow>(
    trendRows.map((row): [string, TrendRow] => [row._id, row])
  )
  const salesTrend: DashboardSalesPoint[] = Array.from(
    { length: days },
    (_, index) => {
      const date = shiftDateString(fromDate, index)
      const row = trendByDate.get(date)
      return {
        date,
        bookings: row?.bookings ?? 0,
        seats: row?.seats ?? 0,
        revenueBdt: row?.revenueBdt ?? 0,
      }
    }
  )

  const topTrains: DashboardTopTrain[] = topTrainRows.map((row) => ({
    trainId: row._id.toHexString(),
    trainCode: row.trainCode ?? "",
    trainName: row.trainName ?? "",
    bookings: row.bookings,
    seats: row.seats,
    revenueBdt: row.revenueBdt,
  }))

  const upcomingSeatsByDate = new Map<string, { bookings: number; seats: number }>()
  for (const row of upcomingRows) {
    const current = upcomingSeatsByDate.get(row._id.travelDate) ?? {
      bookings: 0,
      seats: 0,
    }
    current.bookings += row.bookings
    current.seats += row.seats
    upcomingSeatsByDate.set(row._id.travelDate, current)
  }

  const upcomingDays: DashboardUpcomingDay[] = Array.from(
    { length: UPCOMING_WINDOW_DAYS },
    (_, index) => {
      const travelDate = shiftDateString(toDate, index)
      const row = upcomingSeatsByDate.get(travelDate)
      return {
        travelDate,
        bookings: row?.bookings ?? 0,
        seats: row?.seats ?? 0,
      }
    }
  )

  const upcoming: DashboardUpcomingDeparture[] = upcomingRows.map((row) => ({
    travelDate: row._id.travelDate,
    trainId: row._id.trainId.toHexString(),
    trainCode: row.trainCode ?? "",
    trainName: row.trainName ?? "",
    bookings: row.bookings,
    seats: row.seats,
  }))

  let activeTrains = 0
  let inactiveTrains = 0
  for (const row of fleetRows) {
    if (row._id === "ACTIVE") {
      activeTrains += row.count
    } else if (row._id === "INACTIVE") {
      inactiveTrains += row.count
    }
  }

  const users = {
    total: 0,
    passenger: 0,
    operator: 0,
    admin: 0,
    banned: 0,
  }
  for (const row of roleRows) {
    users.total += row.count
    users[normalizeUserRole(row._id.role)] += row.count
    if (row._id.banned === true) {
      users.banned += row.count
    }
  }

  return {
    range: {
      days,
      fromDate,
      toDate,
      upcomingWindowDays: UPCOMING_WINDOW_DAYS,
    },
    kpis: {
      totalBookings,
      paidBookings: statusTotals.get("PAID")?.bookings ?? 0,
      unpaidBookings: statusTotals.get("UNPAID")?.bookings ?? 0,
      cancelledBookings: statusTotals.get("CANCELLED")?.bookings ?? 0,
      failedBookings: statusTotals.get("FAILED")?.bookings ?? 0,
      seatsSold: paid.seats,
      revenueBdt: paid.revenueBdt,
      averageBookingValueBdt:
        paid.bookings > 0 ? Math.round(paid.revenueBdt / paid.bookings) : 0,
      conversionRatePct:
        totalBookings > 0
          ? Math.round((paid.bookings / totalBookings) * 1000) / 10
          : 0,
      upcomingSeats: upcoming.reduce((sum, row) => sum + row.seats, 0),
      upcomingDepartures: upcoming.length,
      activeTrains,
      inactiveTrains,
    },
    statusMix,
    salesTrend,
    topTrains,
    upcomingDays,
    upcoming,
    users,
  }
}
