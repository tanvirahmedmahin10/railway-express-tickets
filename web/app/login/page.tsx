import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { LoginForm } from "@/components/login-form"
import { getSessionUser } from "@/lib/server-session"

export const metadata: Metadata = {
  title: "Sign in — RailExpress",
  description:
    "Sign in to your RailExpress account to reach your bookings and role-specific workspace.",
}

/**
 * Only same-site paths are allowed as a post-login destination, so a crafted
 * `?next=` cannot turn the login page into an open redirect.
 */
function safeNext(value: string | string[] | undefined) {
  const target = Array.isArray(value) ? value[0] : value

  if (
    !target ||
    !target.startsWith("/") ||
    target.startsWith("//") ||
    target.startsWith("/\\") ||
    target === "/login"
  ) {
    return "/dashboard"
  }

  return target
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string | string[]
    returnUrl?: string | string[]
  }>
}) {
  const params = await searchParams
  const next = safeNext(params.next ?? params.returnUrl)

  if (await getSessionUser()) {
    redirect(next)
  }

  return (
    <main className="flex min-h-[calc(100svh-72px)] items-center bg-concourse">
      <div className="mx-auto w-full max-w-[1080px] px-5 py-10 sm:px-8 lg:py-14">
        <LoginForm next={next} />
      </div>
    </main>
  )
}
