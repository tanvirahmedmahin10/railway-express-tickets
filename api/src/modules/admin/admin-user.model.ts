import { ObjectId } from "mongodb"
import { db } from "../../config/db.ts"

export const USER_ROLES = ["passenger", "operator", "admin"] as const

export type UserRole = (typeof USER_ROLES)[number]

export interface UserDocument {
  _id: ObjectId
  name?: string
  email?: string
  role?: string | null
  image?: string | null
  banned?: boolean | null
  emailVerified?: boolean | null
  createdAt?: Date | null
  updatedAt?: Date | null
}

export const userCollection = db.collection<UserDocument>("user")

export function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" &&
    (USER_ROLES as readonly string[]).includes(value)
  )
}

export function normalizeUserRole(role: unknown): UserRole {
  return isUserRole(role) ? role : "passenger"
}
