import { fromNodeHeaders } from "better-auth/node"
import type { RequestHandler } from "express"

import { auth } from "../lib/auth.ts"

/**
 * Resolves the Better Auth session from the request cookies and exposes the
 * user on `res.locals.user` for downstream handlers.
 *
 * TEMPORARY: admin routes only require *a* session while the role-management
 * UI is being built. Add `requireRole("admin")` (FR-AUTH-03) once the rest of
 * the admin surface is ready.
 */
export const requireAuth: RequestHandler = async (req, res, next) => {
  let session

  try {
    session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    })
  } catch {
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not verify the current session.",
      },
    })
    return
  }

  if (!session) {
    res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Sign in to continue.",
      },
    })
    return
  }

  res.locals.user = session.user
  next()
}
