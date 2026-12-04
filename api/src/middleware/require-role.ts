import type { RequestHandler } from "express"

import { normalizeUserRole, type UserRole } from "../domain/roles.ts"

/**
 * Restricts a route (or router) to the given roles.
 *
 * Must run after `requireAuth`, which puts the Better Auth user on
 * `res.locals.user`. Authenticated requests without the required role get
 * `403 FORBIDDEN` as required by FR-AUTH-03.
 */
export function requireRole(...allowed: UserRole[]): RequestHandler {
  return (_req, res, next) => {
    const user = res.locals.user as { role?: string | null } | undefined

    if (!user) {
      res.status(401).json({
        error: {
          code: "UNAUTHORIZED",
          message: "Sign in to continue.",
        },
      })
      return
    }

    const role = normalizeUserRole(user.role)

    if (!allowed.includes(role)) {
      res.status(403).json({
        error: {
          code: "FORBIDDEN",
          message: `This action requires ${allowed.join(" or ")} access.`,
        },
      })
      return
    }

    next()
  }
}
