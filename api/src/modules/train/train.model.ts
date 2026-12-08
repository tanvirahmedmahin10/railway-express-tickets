import { ObjectId } from "mongodb"

import { db } from "../../config/db.ts"
import type { UserRole } from "../../domain/roles.ts"

export const TRAIN_STATUSES = ["ACTIVE", "INACTIVE"] as const

export type TrainStatus = (typeof TRAIN_STATUSES)[number]

/** Fixed `2+2` single-class layout for the MVP (`UD-05`). */
export interface TrainSeatLayout {
  pattern: "2+2"
  columnsPerRow: 4
  aisleAfterColumn: 2
}

/**
 * Snapshot of the account that created the train. Storing the name, email,
 * and role alongside the id keeps old records attributable even after the
 * account is renamed, promoted, or removed.
 */
export interface TrainCreator {
  userId: string
  name: string
  email: string
  role: UserRole
}

export interface TrainDocument {
  _id: ObjectId
  name: string
  code: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  /** Integer ticket price per seat in BDT (>= 1). */
  fareBdt: number
  seatCapacity: number
  seatLayout: TrainSeatLayout
  status: TrainStatus
  createdBy: TrainCreator
  createdAt: Date
  updatedAt: Date
}

export const FIXED_SEAT_LAYOUT: TrainSeatLayout = {
  pattern: "2+2",
  columnsPerRow: 4,
  aisleAfterColumn: 2,
}

export const trainCollection = db.collection<TrainDocument>("trains")

export function isTrainStatus(value: unknown): value is TrainStatus {
  return (
    typeof value === "string" &&
    (TRAIN_STATUSES as readonly string[]).includes(value)
  )
}
