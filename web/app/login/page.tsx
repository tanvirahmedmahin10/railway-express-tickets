import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { LoginForm } from "@/components/login-form"
import { safeAuthRedirect } from "@/lib/auth-redirect"
import { getSessionUser } from "@/lib/server-session"

export const metadata: Metadata = {
  title: "Sign in — RailExpress",
  description:
    "Sign in to your RailExpress account to reach your bookings and role-specific workspace.",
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
  const next = safeAuthRedirect(params.next ?? params.returnUrl, "/dashboard")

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
