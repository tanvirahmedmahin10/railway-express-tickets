import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"

import { AccessDenied } from "@/components/access-denied"
import { AllBookingsView } from "@/components/bookings/all-bookings-view"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { normalizeRole } from "@/lib/roles"
import { getSessionUser } from "@/lib/server-session"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Bookings — RailExpress Operator",
  description:
    "Browse every RailExpress booking with passenger, train, seats, fare, and payment status.",
}

export default async function OperatorBookingsPage() {
  const user = await getSessionUser()

  if (!user) {
    redirect("/login?next=/operator/bookings")
  }

  const role = normalizeRole(user.role)

  if (role !== "operator" && role !== "admin") {
    return (
      <AccessDenied
        title="The operator workspace is for staff"
        message={`You are signed in as ${user.email} with the ${role} role. The booking ledger is limited to operators and admins.`}
      />
    )
  }

  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <div className="mx-auto w-full max-w-[1240px] px-5 py-10 sm:px-8 lg:py-12">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
              <span aria-hidden="true" className="size-1.5 bg-signal" />
              Operator / Bookings
            </p>
            <h1 className="mt-2.5 text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-graphite sm:text-[36px]">
              Bookings
            </h1>
            <p className="mt-2.5 max-w-[64ch] text-[14px] leading-relaxed text-graphite/65 sm:text-[15px]">
              Every booking in the system, newest first. The page loads one page
              at a time and receives pagination metadata; page controls come
              later.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Badge
              variant="outline"
              className="border-signal/25 bg-signal-soft font-mono text-[9px] tracking-[0.1em] text-signal uppercase"
            >
              Staff view
            </Badge>
            <Link
              href="/operator"
              className={cn(
                buttonVariants({ variant: "rail-outline" }),
                "h-10 gap-2 rounded-[4px] px-4 text-[13px] font-medium"
              )}
            >
              <ArrowLeft
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.9}
              />
              Workspace
            </Link>
          </div>
        </header>

        <div className="mt-8">
          <AllBookingsView />
        </div>
      </div>
    </main>
  )
}
