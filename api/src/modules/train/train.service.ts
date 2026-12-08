import { ObjectId, type Filter } from "mongodb"

import type { UserRole } from "../../domain/roles.ts"
import {
  FIXED_SEAT_LAYOUT,
  isTrainStatus,
  trainCollection,
  type TrainDocument,
  type TrainSeatLayout,
  type TrainStatus,
} from "./train.model.ts"

/** Authenticated account performing the request. */
export interface TrainActor {
  id: string
  name: string
  email: string
  role: UserRole
}

export interface TrainCreatorDTO {
  userId: string
  name: string
  email: string
  role: UserRole
}

export interface TrainDTO {
  id: string
  name: string
  code: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  fareBdt: number
  seatCapacity: number
  seatLayout: TrainSeatLayout
  status: TrainStatus
  createdBy: TrainCreatorDTO
  createdAt: string
  updatedAt: string
}

export interface TrainInput {
  name: string
  code: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  fareBdt: number
  seatCapacity: number
  status?: TrainStatus
}

export interface TrainPatch {
  name?: string
  code?: string
  origin?: string
  destination?: string
  departureTime?: string
  arrivalTime?: string
  fareBdt?: number
  seatCapacity?: number
  status?: TrainStatus
}

export interface PublicTrainDTO {
  id: string
  name: string
  code: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  fareBdt: number
  seatCapacity: number
  seatLayout: TrainSeatLayout
  status: TrainStatus
}

export interface ListPublicTrainsQuery {
  origin?: string
  destination?: string
  search?: string
}

export interface ListPublicTrainsResult {
  trains: PublicTrainDTO[]
  totalItems: number
}

export interface ListTrainsResult {
  trains: TrainDTO[]
  totalItems: number
}

let indexesPromise: Promise<void> | null = null

type LegacyTrain = Record<string, unknown> & { _id: ObjectId }

const DHAKA_TIME_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
})

function normalizeStoredTime(value: unknown): string {
  if (typeof value === "string") {
    const trimmed = value.trim()
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(trimmed)) {
      return trimmed
    }

    const parsed = new Date(trimmed)
    if (!Number.isNaN(parsed.getTime())) {
      return DHAKA_TIME_FORMATTER.format(parsed)
    }

    return ""
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return DHAKA_TIME_FORMATTER.format(value)
  }

  return ""
}

const DEFAULT_TRAIN_FARE_BDT = 500

export function normalizeStoredFareBdt(value: unknown): number {
  const parsed = Number(value)
  if (Number.isInteger(parsed) && parsed >= 1) {
    return parsed
  }

  return DEFAULT_TRAIN_FARE_BDT
}

function normalizeStoredStation(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, 80) : ""
}

/**
 * Upgrades pre-schema train documents (the old `number`/`capacity` shape) to
 * the documented master-data shape. Without this, the unique `code` index
 * would reject multiple legacy documents because they all lack `code`.
 *
 * Legacy rows are attributed to a system snapshot, not to a real operator, so
 * they only appear in the admin fleet list.
 */
async function migrateLegacyTrains(): Promise<number> {
  const legacy = (await trainCollection
    .find({ createdBy: { $exists: false } } as Filter<TrainDocument>)
    .toArray()) as unknown as LegacyTrain[]

  if (legacy.length === 0) {
    return 0
  }

  const current = await trainCollection
    .find({ createdBy: { $exists: true } } as Filter<TrainDocument>, {
      projection: { code: 1 },
    })
    .toArray()
  const usedCodes = new Set(current.map((train) => train.code))

  for (const train of legacy) {
    const rawNumber = typeof train.number === "string" ? train.number : ""
    const base =
      rawNumber
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9-]/g, "")
        .slice(0, 20) ||
      `LEGACY-${train._id.toHexString().slice(-6).toUpperCase()}`

    let code = base
    let suffix = 1

    while (usedCodes.has(code)) {
      const tail = `-${suffix}`
      code = `${base.slice(0, 20 - tail.length)}${tail}`
      suffix += 1
    }

    usedCodes.add(code)

    const rawCapacity = Number(train.capacity ?? train.seatCapacity)
    const seatCapacity =
      Number.isInteger(rawCapacity) && rawCapacity >= 1 && rawCapacity <= 100
        ? rawCapacity
        : 100
    const createdAt =
      train.createdAt instanceof Date ? train.createdAt : new Date()
    const updatedAt =
      train.updatedAt instanceof Date ? train.updatedAt : createdAt

    await trainCollection.updateOne(
      { _id: train._id } as Filter<TrainDocument>,
      {
        $set: {
          name:
            typeof train.name === "string" && train.name.trim().length >= 2
              ? train.name.trim().slice(0, 80)
              : "Legacy train",
          code,
          origin: normalizeStoredStation(train.origin),
          destination: normalizeStoredStation(train.destination),
          departureTime: normalizeStoredTime(train.departureTime),
          arrivalTime: normalizeStoredTime(train.arrivalTime),
          fareBdt: normalizeStoredFareBdt(train.fareBdt),
          seatCapacity,
          seatLayout: FIXED_SEAT_LAYOUT,
          status: isTrainStatus(train.status) ? train.status : "ACTIVE",
          createdBy: {
            userId: "legacy-import",
            name: "Legacy import",
            email: "seed@railexpress.local",
            role: "admin" as UserRole,
          },
          createdAt,
          updatedAt,
        },
        $unset: {
          number: "",
          timezone: "",
          fare: "",
          capacity: "",
          confirmedCount: "",
        },
      } as never
    )
  }

  return legacy.length
}

/**
 * Migrates legacy rows and creates the train indexes once per process. The
 * unique `code` index is what turns a duplicate train code into `E11000`; the
 * compound index serves the operator's "only my trains" list.
 * `npm run init-indexes` runs the same code.
 */
export function ensureTrainIndexes(): Promise<void> {
  if (!indexesPromise) {
    indexesPromise = migrateLegacyTrains()
      .then(() =>
        Promise.all([
          trainCollection.createIndex(
            { code: 1 },
            { unique: true, name: "uniq_train_code" }
          ),
          trainCollection.createIndex(
            { "createdBy.userId": 1, createdAt: -1 },
            { name: "creator_created" }
          ),
        ])
      )
      .then(() => undefined)
      .catch((error: unknown) => {
        indexesPromise = null
        throw error
      })
  }

  return indexesPromise
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

const STATION_CODE_TO_NAME: Record<string, string> = {
  DAC: "Dhaka",
  DHK: "Dhaka",
  CTG: "Chattogram",
  CGP: "Chattogram",
  CMM: "Cumilla",
  CML: "Cumilla",
  FNI: "Feni",
  BHB: "Bhairab",
  SYL: "Sylhet",
  RJSH: "Rajshahi",
  RJH: "Rajshahi",
  KHL: "Khulna",
  CXB: "Cox's Bazar",
}

function resolveStationFilter(value?: string): string {
  const trimmed = value?.trim() ?? ""
  if (!trimmed) {
    return ""
  }

  return STATION_CODE_TO_NAME[trimmed.toUpperCase()] ?? trimmed
}

function toPublicTrainDTO(train: TrainDocument): PublicTrainDTO {
  return {
    id: train._id.toHexString(),
    name: train.name,
    code: train.code,
    origin: normalizeStoredStation(train.origin),
    destination: normalizeStoredStation(train.destination),
    departureTime: normalizeStoredTime(train.departureTime),
    arrivalTime: normalizeStoredTime(train.arrivalTime),
    fareBdt: normalizeStoredFareBdt(train.fareBdt),
    seatCapacity: train.seatCapacity,
    seatLayout: train.seatLayout,
    status: train.status,
  }
}

export async function listPublicTrains(
  query: ListPublicTrainsQuery = {}
): Promise<ListPublicTrainsResult> {
  await ensureTrainIndexes()

  const filter: Filter<TrainDocument> = {}
  const origin = resolveStationFilter(query.origin)
  const destination = resolveStationFilter(query.destination)
  const term = query.search?.trim() ?? ""

  if (origin) {
    filter.origin = new RegExp(escapeRegExp(origin), "i")
  }

  if (destination) {
    filter.destination = new RegExp(escapeRegExp(destination), "i")
  }

  if (term) {
    const pattern = new RegExp(escapeRegExp(term), "i")
    filter.$or = [
      { name: pattern },
      { code: pattern },
      { origin: pattern },
      { destination: pattern },
    ]
  }

  const trains = await trainCollection
    .find(filter)
    .sort({ departureTime: 1, name: 1, _id: 1 })
    .toArray()

  return {
    trains: trains.map((train) => toPublicTrainDTO(train)),
    totalItems: trains.length,
  }
}

export async function getPublicTrainById(
  trainId: string
): Promise<PublicTrainDTO | null> {
  await ensureTrainIndexes()

  const train = await trainCollection.findOne({
    _id: new ObjectId(trainId),
  })

  return train ? toPublicTrainDTO(train) : null
}

function toTrainDTO(train: TrainDocument): TrainDTO {
  return {
    id: train._id.toHexString(),
    name: train.name,
    code: train.code,
    origin: normalizeStoredStation(train.origin),
    destination: normalizeStoredStation(train.destination),
    departureTime: normalizeStoredTime(train.departureTime),
    arrivalTime: normalizeStoredTime(train.arrivalTime),
    fareBdt: normalizeStoredFareBdt(train.fareBdt),
    seatCapacity: train.seatCapacity,
    seatLayout: train.seatLayout,
    status: train.status,
    createdBy: {
      userId: train.createdBy.userId,
      name: train.createdBy.name,
      email: train.createdBy.email,
      role: train.createdBy.role,
    },
    createdAt: train.createdAt.toISOString(),
    updatedAt: train.updatedAt.toISOString(),
  }
}

/**
 * Admins manage every train. Operators are restricted to records they
 * created, so the same filter guards read, update, and delete.
 */
function scopeFilter(actor: TrainActor): Filter<TrainDocument> {
  if (actor.role === "admin") {
    return {}
  }

  return { "createdBy.userId": actor.id } as unknown as Filter<TrainDocument>
}

export async function listTrains({
  search,
  status,
  page,
  limit,
  actor,
}: {
  search: string
  status?: TrainStatus
  page: number
  limit: number
  actor: TrainActor
}): Promise<ListTrainsResult> {
  const filter: Filter<TrainDocument> = { ...scopeFilter(actor) }
  const term = search.trim()

  if (status) {
    filter.status = status
  }

  if (term) {
    const pattern = new RegExp(escapeRegExp(term), "i")
    filter.$or = [
      { name: pattern },
      { code: pattern },
      { origin: pattern },
      { destination: pattern },
    ]
  }

  const [trains, totalItems] = await Promise.all([
    trainCollection
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    trainCollection.countDocuments(filter),
  ])

  return {
    trains: trains.map((train) => toTrainDTO(train)),
    totalItems,
  }
}

export async function getTrainById(
  trainId: string,
  actor: TrainActor
): Promise<TrainDTO | null> {
  const train = await trainCollection.findOne({
    _id: new ObjectId(trainId),
    ...scopeFilter(actor),
  })

  return train ? toTrainDTO(train) : null
}

export async function createTrain(
  input: TrainInput,
  actor: TrainActor
): Promise<TrainDTO> {
  await ensureTrainIndexes()

  const now = new Date()
  const train: TrainDocument = {
    _id: new ObjectId(),
    name: input.name,
    code: input.code,
    origin: input.origin,
    destination: input.destination,
    departureTime: input.departureTime,
    arrivalTime: input.arrivalTime,
    fareBdt: input.fareBdt,
    seatCapacity: input.seatCapacity,
    seatLayout: FIXED_SEAT_LAYOUT,
    status: input.status ?? "ACTIVE",
    createdBy: {
      userId: actor.id,
      name: actor.name,
      email: actor.email,
      role: actor.role,
    },
    createdAt: now,
    updatedAt: now,
  }

  await trainCollection.insertOne(train)

  return toTrainDTO(train)
}

export async function updateTrain(
  trainId: string,
  patch: TrainPatch,
  actor: TrainActor
): Promise<TrainDTO | null> {
  await ensureTrainIndexes()

  const updates: Partial<TrainDocument> = { updatedAt: new Date() }

  if (patch.name !== undefined) {
    updates.name = patch.name
  }

  if (patch.code !== undefined) {
    updates.code = patch.code
  }

  if (patch.origin !== undefined) {
    updates.origin = patch.origin
  }

  if (patch.destination !== undefined) {
    updates.destination = patch.destination
  }

  if (patch.departureTime !== undefined) {
    updates.departureTime = patch.departureTime
  }

  if (patch.arrivalTime !== undefined) {
    updates.arrivalTime = patch.arrivalTime
  }

  if (patch.fareBdt !== undefined) {
    updates.fareBdt = patch.fareBdt
  }

  if (patch.seatCapacity !== undefined) {
    updates.seatCapacity = patch.seatCapacity
  }

  if (patch.status !== undefined) {
    updates.status = patch.status
  }

  const train = await trainCollection.findOneAndUpdate(
    { _id: new ObjectId(trainId), ...scopeFilter(actor) },
    { $set: updates },
    { returnDocument: "after" }
  )

  return train ? toTrainDTO(train) : null
}

export async function deleteTrain(
  trainId: string,
  actor: TrainActor
): Promise<boolean> {
  const result = await trainCollection.deleteOne({
    _id: new ObjectId(trainId),
    ...scopeFilter(actor),
  })

  return result.deletedCount > 0
}
