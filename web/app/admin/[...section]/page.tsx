import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, Construction, UserCog } from "lucide-react"

import { cn } from "@/lib/utils"

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable"

const SECTION_LABELS: Record<string, string> = {
  stations: "Stations",
  trains: "Trains",
  routes: "Routes",
  trips: "Trips & schedules",
  operators: "Operators",
  bookings: "All bookings",
  reconciliation: "Manual refunds",
}

function titleize(value: string) {
  return value
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}

function resolveSection(section: string[]) {
  const slug = section[section.length - 1] ?? "admin"
  return SECTION_LABELS[slug] ?? titleize(slug) ?? "Admin"
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string[] }>
}): Promise<Metadata> {
  const { section } = await params
  return { title: `${resolveSection(section)} — RailExpress Admin` }
}

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string[] }>
}) {
  const { section } = await params
  const label = resolveSection(section)

  return (
    <div className="mx-auto w-full max-w-[760px] py-6 sm:py-10">
      <div className="rounded-[10px] border border-steel bg-timetable p-7 shadow-[0_24px_60px_-50px_rgba(17,28,40,0.45)] sm:p-9">
        <span className="flex size-12 items-center justify-center rounded-full bg-concourse text-rail">
          <Construction
            aria-hidden="true"
            className="size-5"
            strokeWidth={1.8}
          />
        </span>
        <p className="mt-5 font-mono text-[9px] font-medium tracking-[0.14em] text-signal uppercase">
          Admin / {label}
        </p>
        <h1 className="mt-2 text-[26px] leading-tight font-semibold tracking-[-0.025em] text-graphite sm:text-[30px]">
          {label} is next.
        </h1>
        <p className="mt-2.5 max-w-[58ch] text-[14px] leading-relaxed text-graphite/60">
          This workspace is scaffolded inside the admin layout and will be
          implemented in its own pass. The navigation, page shell, and access
          boundaries are already in place.
        </p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Link
            href="/admin"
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
            Back to overview
          </Link>
          <Link
            href="/admin/users"
            className={cn(
              "inline-flex h-10 items-center justify-center gap-2 rounded-[4px] bg-rail px-4 text-[13px] font-semibold text-white transition-colors hover:bg-rail-deep",
              focusRing
            )}
          >
            <UserCog
              aria-hidden="true"
              className="size-4"
              strokeWidth={1.8}
            />
            Users & roles
          </Link>
        </div>
      </div>
    </div>
  )
}
