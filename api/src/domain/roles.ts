export const USER_ROLES = ["passenger", "operator", "admin"] as const

export type UserRole = (typeof USER_ROLES)[number]

export function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" &&
    (USER_ROLES as readonly string[]).includes(value)
  )
}

export function normalizeUserRole(role: unknown): UserRole {
  return isUserRole(role) ? role : "passenger"
}
