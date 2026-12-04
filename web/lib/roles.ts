export type Role = "passenger" | "operator" | "admin"

export const ROLE_LABELS: Record<Role, string> = {
  passenger: "Passenger",
  operator: "Operator",
  admin: "Admin",
}

export function normalizeRole(role: string | null | undefined): Role {
  return role === "admin" || role === "operator" ? role : "passenger"
}
