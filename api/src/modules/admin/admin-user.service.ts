import { ObjectId, type Filter } from "mongodb"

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
