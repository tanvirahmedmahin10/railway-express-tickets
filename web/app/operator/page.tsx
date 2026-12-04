import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, ScanLine, ShieldCheck } from "lucide-react"

import { AccessDenied } from "@/components/access-denied"
import { normalizeRole } from "@/lib/roles"
import { getSessionUser } from "@/lib/server-session"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Operator workspace — RailExpress",
  description:
    "RailExpress operator workspace for counter bookings, ticket verification, and trip manifests.",
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable"

export default async function OperatorPlaceholderPage() {
  const user = await getSessionUser()

  if (!user) {
    redirect("/login?next=/operator")
  }

  const role = normalizeRole(user.role)

  if (role !== "operator" && role !== "admin") {
    return (
      <AccessDenied
        title="The operator workspace is for staff"
        message={`You are signed in as ${user.email} with the ${role} role. Counter bookings, verification, and manifests are limited to operators and admins.`}
      />
    )
  }

  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <div className="mx-auto w-full max-w-[720px] px-5 py-12 sm:px-8 sm:py-16">
        <div className="rounded-[10px] border border-steel bg-timetable p-7 shadow-[0_24px_60px_-50px_rgba(17,28,40,0.45)] sm:p-9">
          <span className="flex size-12 items-center justify-center rounded-full bg-concourse text-rail">
            <ScanLine
              aria-hidden="true"
              className="size-5"
              strokeWidth={1.8}
            />
          </span>
          <p className="mt-5 font-mono text-[9px] font-medium tracking-[0.14em] text-signal uppercase">
            Operator / Field tools
          </p>
          <h1 className="mt-2 text-[26px] leading-tight font-semibold tracking-[-0.025em] text-graphite sm:text-[30px]">
            Operator workspace is next.
          </h1>
          <p className="mt-2.5 max-w-[58ch] text-[14px] leading-relaxed text-graphite/60">
            Counter booking, PNR verification, and the trip manifest will be
            built here. Admins will reach the same verify and manifest tools
            from the admin console.
          </p>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Link
              href="/admin"
              className={cn(
                "inline-flex h-10 items-center justify-center gap-2 rounded-[4px] bg-rail px-4 text-[13px] font-semibold text-white transition-colors hover:bg-rail-deep",
                focusRing
              )}
            >
              <ShieldCheck
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.8}
              />
              Admin console
            </Link>
            <Link
              href="/dashboard"
              className={cn(
                "inline-flex h-10 items-center justify-center gap-2 rounded-[4px] border border-steel px-4 text-[13px] font-medium text-graphite/75 transition-colors hover:border-rail hover:text-rail",
                focusRing
              )}
            >
              <ArrowLeft
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.8}
              />
              My dashboard
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
