import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { RegisterForm } from "@/components/register-form"
import { safeAuthRedirect } from "@/lib/auth-redirect"
import { getSessionUser } from "@/lib/server-session"

export const metadata: Metadata = {
  title: "Create a passenger account — RailExpress",
  description:
    "Register a RailExpress passenger account with your name, email, and password. No verification email is required.",
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string | string[]
    returnUrl?: string | string[]
  }>
}) {
  const params = await searchParams
  const next = safeAuthRedirect(params.next ?? params.returnUrl, "/")

  if (await getSessionUser()) {
    redirect(next)
  }

  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <RegisterForm next={next} />
    </main>
  )
}
