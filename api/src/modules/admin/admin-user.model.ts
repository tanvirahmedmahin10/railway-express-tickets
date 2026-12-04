import { ObjectId } from "mongodb"

import { db } from "../../config/db.ts"

export { USER_ROLES, isUserRole, normalizeUserRole } from "../../domain/roles.ts"
export type { UserRole } from "../../domain/roles.ts"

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
