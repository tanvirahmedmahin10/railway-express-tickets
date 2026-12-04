import { cookies } from "next/headers"

const serverApiUrl = process.env.SERVER_API_URL ?? "http://localhost:4000"

export type SessionUser = {
  id: string
  name: string
  email: string
  role?: string | null
  image?: string | null
}

/**
 * Reads the Better Auth session on the server.
 *
 * Pages cannot call the client helper, so the incoming cookies are forwarded
 * to the Express API. Returns `null` for guests and whenever the API is
 * unreachable, which callers treat as "not signed in".
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieHeader = (await cookies()).toString()

  if (!cookieHeader) {
    return null
  }

  try {
    const response = await fetch(`${serverApiUrl}/api/auth/get-session`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    })

    if (!response.ok) {
      return null
    }

    const body = (await response.json().catch(() => null)) as {
      user?: SessionUser
    } | null

    return body?.user ?? null
  } catch {
    return null
  }
}
