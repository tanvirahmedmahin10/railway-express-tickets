"use client"

import { createAuthClient } from "better-auth/react"
import { adminClient } from "better-auth/client/plugins"

/**
 * Calls stay same-origin (`/api/auth/*`). Next.js rewrites that path to the
 * Express API, which keeps Better Auth's HttpOnly session cookie first-party.
 */
export const authClient = createAuthClient({
  plugins: [adminClient()],
})
