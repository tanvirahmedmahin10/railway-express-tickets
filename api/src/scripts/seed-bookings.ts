import "dotenv/config"
import { ObjectId } from "mongodb"

import { connectToMongoDB, db, disconnectFromMongoDB } from "../config/db.ts"
import {
  bookingCollection,
  type BookingDocument,
  type BookingStatus,
} from "../modules/bookings/booking.model.ts"
import { ensureBookingIndexes } from "../modules/bookings/booking.service.ts"
import {
  trainCollection,
  type TrainDocument,
} from "../modules/train/train.model.ts"
import { normalizeStoredFareBdt } from "../modules/train/train.service.ts"

/**
 * Seeds a fixed batch of demo bookings so the passenger history, the staff
 * train view, and the admin dashboard all have believable traffic to render.
 *
 * Idempotent: every generated booking gets a deterministic `_id`, so running
 * the script again replaces the same 67 records instead of duplicating them.
 *
 *   npm run seed:bookings
 *
 * Override the owning account with `SEED_BOOKING_EMAIL=you@example.com`.
 */

const SEED_BOOKING_COUNT = 67
const DHAKA_TIME_ZONE = "Asia/Dhaka"

/**
 * Status mix: roughly 60% paid, 18% unpaid, 12% cancelled, 10% failed. Every
 * status appears at least once so the UI filters and dashboard mix all render.
 */
const STATUS_PLAN: readonly BookingStatus[] = [
  ...Array<BookingStatus>(40).fill("PAID"),
  ...Array<BookingStatus>(12).fill("UNPAID"),
  ...Array<BookingStatus>(8).fill("CANCELLED"),
  ...Array<BookingStatus>(7).fill("FAILED"),
]

const FIRST_NAMES = [
  "Ayesha",
  "Rafiq",
  "Nusrat",
  "Tanvir",
  "Sadia",
  "Imran",
  "Farhana",
  "Mahmud",
  "Rumana",
  "Shakib",
  "Tasnim",
  "Arif",
  "Nabila",
  "Rashed",
  "Sumaiya",
  "Hasan",
  "Jannat",
  "Fahim",
  "Mim",
  "Rony",
  "Shila",
  "Kamal",
  "Sultana",
  "Anik",
  "Rima",
  "Naeem",
  "Tania",
  "Sohel",
  "Farzana",
  "Rakib",
] as const

const LAST_NAMES = [
  "Ahmed",
  "Islam",
  "Hossain",
  "Rahman",
  "Chowdhury",
  "Khan",
  "Akter",
  "Sarker",
  "Mia",
  "Begum",
  "Hasan",
  "Karim",
  "Das",
  "Roy",
  "Siddiqui",
] as const

interface SeedAccount {
  _id: ObjectId
  name: string
  email: string
}

interface UserRow {
  _id: ObjectId
  name?: string
  email?: string
  role?: string
}

/** Small deterministic PRNG so re-runs produce the same demo dataset. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0

  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1))
}

function pick<T>(rng: () => number, values: readonly T[]): T {
  return values[randInt(rng, 0, values.length - 1)] as T
}

function shuffle<T>(rng: () => number, values: readonly T[]): T[] {
  const copy = [...values]

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapWith = randInt(rng, 0, index)
    const temp = copy[index] as T
    copy[index] = copy[swapWith] as T
    copy[swapWith] = temp
  }

  return copy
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

/**
 * Stable ObjectId per seed slot. The `6b5eed` prefix makes seeded rows easy to
 * recognise in MongoDB Compass while still reading as a normal ObjectId.
 */
function seedObjectId(index: number): ObjectId {
  const slot = (index + 1).toString(16).padStart(2, "0")
  return new ObjectId(`6b5eed${slot}${"0".repeat(16)}`)
}

function passengerName(rng: () => number): string {
  return `${pick(rng, FIRST_NAMES)} ${pick(rng, LAST_NAMES)}`
}

async function resolveSeedAccount(): Promise<SeedAccount> {
  const projection = { name: 1, email: 1, role: 1, createdAt: 1 } as const
  const requestedEmail = process.env.SEED_BOOKING_EMAIL?.trim()

  const candidates: UserRow[] = []

  if (requestedEmail) {
    const requested = await db
      .collection<UserRow>("user")
      .findOne(
        { email: requestedEmail },
        { projection }
      )

    if (requested) {
      candidates.push(requested)
    }
  }

  const passenger = await db
    .collection<UserRow>("user")
    .findOne({ role: "passenger" }, { projection, sort: { createdAt: 1, _id: 1 } })

  if (passenger) {
    candidates.push(passenger)
  }

  const anyUser = await db
    .collection<UserRow>("user")
    .findOne({}, { projection, sort: { createdAt: 1, _id: 1 } })

  if (anyUser) {
    candidates.push(anyUser)
  }

  const account = candidates[0]

  if (!account) {
    throw new Error(
      "No user exists to own the demo bookings. Register an account (or run the train seed) first."
    )
  }

  if (requestedEmail && account.email !== requestedEmail) {
    console.warn(
      `SEED_BOOKING_EMAIL="${requestedEmail}" was not found; using ${account.email}.`
    )
  }

  return {
    _id: account._id,
    name:
      typeof account.name === "string" && account.name.trim()
        ? account.name.trim()
        : account.email?.split("@")[0] || "Passenger",
    email:
      typeof account.email === "string" && account.email.trim()
        ? account.email.trim()
        : "passenger@railexpress.local",
  }
}

async function main() {
  await connectToMongoDB()
  await ensureBookingIndexes()

  const account = await resolveSeedAccount()

  const trains: TrainDocument[] = await trainCollection
    .find({ status: "ACTIVE" })
    .sort({ code: 1 })
    .toArray()

  if (trains.length === 0) {
    throw new Error(
      "No ACTIVE trains found. Run `npm run seed:trains` before seeding bookings."
    )
  }

  const rng = mulberry32(0x5eedb00c)
  const statuses = shuffle(rng, STATUS_PLAN)
  const now = Date.now()
  const todayDhaka = dhakaDateString(new Date(now))

  let inserted = 0
  let updated = 0

  for (let index = 0; index < SEED_BOOKING_COUNT; index += 1) {
    const train = pick(rng, trains)
    const status = statuses[index] as BookingStatus
    const seatCount = pick(rng, [1, 1, 1, 2, 2, 3, 4] as const)

    // Booking happened 0-19 days ago, so the default 14-day dashboard trend
    // and the 7-day upcoming window both have data.
    const createdAt = new Date(
      now - randInt(rng, 0, 19) * 86_400_000 - randInt(rng, 0, 23) * 3_600_000
    )

    // Travel 1-12 days after booking; a few therefore fall in the past.
    const travelDate = shiftDateString(dhakaDateString(createdAt), randInt(rng, 1, 12))

    const seatNumbers: number[] = []
    const seatPool = Array.from(
      { length: train.seatCapacity },
      (_, seatIndex) => seatIndex + 1
    )

    while (seatNumbers.length < seatCount) {
      const candidate = pick(rng, seatPool)
      if (!seatNumbers.includes(candidate)) {
        seatNumbers.push(candidate)
      }
    }

    seatNumbers.sort((a, b) => a - b)

    const passengerSeats = seatNumbers.map((seatNumber, passengerIndex) => ({
      name: passengerIndex === 0 ? account.name : passengerName(rng),
      seatNumber,
    }))

    const unitFareBdt = normalizeStoredFareBdt(train.fareBdt)
    const totalFareBdt = unitFareBdt * seatCount
    const tranId =
      status === "PAID" || status === "FAILED"
        ? `BRX-SEED-${String(index + 1).padStart(4, "0")}`
        : null

    const booking: BookingDocument = {
      _id: seedObjectId(index),
      passengerUserId: account._id,
      channel: "ONLINE",
      status,
      tranId,
      customer: {
        name: account.name,
        email: account.email,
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
      travelDate,
      seatNumbers,
      seatCount,
      passengers: passengerSeats,
      pricing: {
        currency: "BDT",
        unitFareBdt,
        totalFareBdt,
      },
      createdAt,
      updatedAt: createdAt,
    }

    const result = await bookingCollection.replaceOne(
      { _id: booking._id },
      booking,
      { upsert: true }
    )

    if (result.upsertedCount > 0) {
      inserted += 1
    } else if (result.matchedCount > 0) {
      updated += 1
    }
  }

  const totalInCollection = await bookingCollection.countDocuments()
  const statusCounts = await bookingCollection
    .aggregate<{ _id: BookingStatus; count: number }>([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ])
    .toArray()

  console.log(
    JSON.stringify(
      {
        event: "BOOKINGS_SEEDED",
        seedRecords: SEED_BOOKING_COUNT,
        inserted,
        updated,
        totalInCollection,
        owner: account.email,
        activeTrains: trains.length,
        travelDateWindow: {
          today: todayDhaka,
          farthest: shiftDateString(todayDhaka, 31),
        },
        statusCounts: Object.fromEntries(
          statusCounts.map((row) => [row._id, row.count])
        ),
      },
      null,
      2
    )
  )
}

main()
  .catch((error: unknown) => {
    console.error("Failed to seed demo bookings:", error)
    process.exitCode = 1
  })
  .finally(disconnectFromMongoDB)
