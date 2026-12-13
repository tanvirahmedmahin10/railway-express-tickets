import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import {
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  ScanLine,
  ShieldCheck,
  Ticket,
  Train,
} from "lucide-react"

import { AccessDenied } from "@/components/access-denied"
import { normalizeRole } from "@/lib/roles"
import { getSessionUser } from "@/lib/server-session"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Operator workspace — RailExpress",
  description:
    "RailExpress operator workspace for train records, counter bookings, ticket verification, and trip manifests.",
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable"

const TOOLS = [
  {
    href: "/operator/trains",
    label: "My trains",
    description:
      "Add fleet records and manage only the trains your account created.",
    icon: Train,
    available: true,
  },
  {
    href: "/operator/bookings",
    label: "Bookings",
    description: "Browse every booking in the system, newest first.",
    icon: Ticket,
    available: true,
  },
  {
    href: null,
    label: "Counter booking",
    description: "Sell walk-in seats and issue counter tickets.",
    icon: CalendarPlus,
    available: false,
  },
  {
    href: null,
    label: "Verify & manifest",
    description: "Look up a PNR or print the confirmed manifest for a trip.",
    icon: ScanLine,
    available: false,
  },
] as const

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
      <div className="mx-auto w-full max-w-[980px] px-5 py-12 sm:px-8 sm:py-16">
        <div className="rounded-[10px] border border-steel bg-timetable p-7 shadow-[0_24px_60px_-50px_rgba(17,28,40,0.45)] sm:p-9">
          <span className="flex size-12 items-center justify-center rounded-full bg-concourse text-rail">
            <ShieldCheck
              aria-hidden="true"
              className="size-5"
              strokeWidth={1.8}
            />
          </span>
          <p className="mt-5 font-mono text-[9px] font-medium tracking-[0.14em] text-signal uppercase">
            Operator / Workspace
          </p>
          <h1 className="mt-2 text-[26px] leading-tight font-semibold tracking-[-0.025em] text-graphite sm:text-[30px]">
            Operator workspace
          </h1>
          <p className="mt-2.5 max-w-[62ch] text-[14px] leading-relaxed text-graphite/60">
            Train records are ready. Counter booking, PNR verification, and the
            trip manifest will be added here next.
          </p>

          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.map((tool) => {
              const Icon = tool.icon
              const content = (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-9 items-center justify-center rounded-[6px] bg-concourse text-rail">
                      <Icon
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.8}
                      />
                    </span>
                    {tool.available ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[9px] font-medium tracking-[0.1em] text-signal uppercase">
                        Open
                        <ArrowRight
                          aria-hidden="true"
                          className="size-3"
                          strokeWidth={2}
                        />
                      </span>
                    ) : (
                      <span className="font-mono text-[9px] font-medium tracking-[0.1em] text-graphite/35 uppercase">
                        Next
                      </span>
                    )}
                  </div>
                  <p className="mt-4 text-[14px] font-semibold text-graphite">
                    {tool.label}
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-graphite/55">
                    {tool.description}
                  </p>
                </>
              )

              if (tool.available && tool.href) {
                return (
                  <Link
                    key={tool.label}
                    href={tool.href}
                    className={cn(
                      "rounded-[8px] border border-steel bg-timetable p-4 transition-colors hover:border-rail hover:bg-concourse/60",
                      focusRing
                    )}
                  >
                    {content}
                  </Link>
                )
              }

              return (
                <div
                  key={tool.label}
                  className="rounded-[8px] border border-steel-soft bg-concourse/30 p-4 opacity-80"
                >
                  {content}
                </div>
              )
            })}
          </div>

          <div className="mt-7 flex flex-col gap-2 sm:flex-row">
            {role === "admin" ? (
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
            ) : null}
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
