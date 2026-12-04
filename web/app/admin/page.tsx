import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRight,
  CalendarDays,
  LayoutDashboard,
  MapPin,
  ReceiptText,
  Route,
  ShieldCheck,
  Ticket,
  Train,
  UserCog,
  Users,
} from "lucide-react"

import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Admin overview — RailExpress",
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable"

const KPIS = [
  { label: "Scheduled trips", note: "Awaiting API" },
  { label: "Confirmed bookings", note: "CONFIRMED only" },
  { label: "Seats sold", note: "CONFIRMED only" },
  { label: "Confirmed revenue", note: "BDT • CONFIRMED only" },
] as const

const WORKSPACES = [
  {
    href: "/admin/stations",
    label: "Stations",
    description: "Create and maintain station master data.",
    icon: MapPin,
  },
  {
    href: "/admin/trains",
    label: "Trains",
    description: "Fleet details and 1–100 seat capacity.",
    icon: Train,
  },
  {
    href: "/admin/routes",
    label: "Routes",
    description: "Ordered stops with cumulative leg fares.",
    icon: Route,
  },
  {
    href: "/admin/trips",
    label: "Trips & schedules",
    description: "Schedule departures and manage status.",
    icon: CalendarDays,
  },
  {
    href: "/admin/operators",
    label: "Operators",
    description: "Provision and disable operator accounts.",
    icon: Users,
  },
  {
    href: "/admin/bookings",
    label: "All bookings",
    description: "Browse the system-wide booking ledger.",
    icon: Ticket,
  },
  {
    href: "/admin/reconciliation",
    label: "Manual refunds",
    description: "Reconcile flagged gateway transactions.",
    icon: ReceiptText,
  },
  {
    href: "/admin/users",
    label: "Users & roles",
    description: "Switch accounts between the three roles.",
    icon: UserCog,
  },
] as const

export default function AdminOverviewPage() {
  return (
    <div className="space-y-8">
      <header>
        <p className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
          <span aria-hidden="true" className="size-1.5 bg-signal" />
          Admin / Overview
        </p>
        <h1 className="mt-2.5 text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-graphite sm:text-[36px]">
          Operations overview
        </h1>
        <p className="mt-2.5 max-w-[68ch] text-[14px] leading-relaxed text-graphite/65 sm:text-[15px]">
          The admin shell is in place. KPI tiles are placeholders until the
          dashboard API is connected, and each workspace below will be filled
          in one page at a time.
        </p>
      </header>

      <section aria-label="Overview metrics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {KPIS.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-[10px] border border-steel bg-timetable p-5"
          >
            <p className="font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/45 uppercase">
              {kpi.label}
            </p>
            <p className="mt-3 text-[28px] leading-none font-semibold tracking-[-0.03em] text-graphite">
              —
            </p>
            <p className="mt-2 text-[11px] text-graphite/45">{kpi.note}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <section className="rounded-[10px] border border-steel bg-timetable p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/45 uppercase">
                Workspace map
              </p>
              <h2 className="mt-1.5 text-[19px] leading-tight font-semibold tracking-[-0.02em] text-graphite">
                Admin pages
              </h2>
            </div>
            <Link
              href="/admin/users"
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-[4px] bg-rail px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-rail-deep",
                focusRing
              )}
            >
              Users & roles
              <ArrowRight
                aria-hidden="true"
                className="size-3.5"
                strokeWidth={1.9}
              />
            </Link>
          </div>

          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {WORKSPACES.map((workspace) => {
              const Icon = workspace.icon

              return (
                <Link
                  key={workspace.href}
                  href={workspace.href}
                  className={cn(
                    "group/link flex items-start gap-3 rounded-[6px] border border-steel-soft bg-concourse/50 p-3.5 transition-colors hover:border-signal/40 hover:bg-signal-soft/50",
                    focusRing
                  )}
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-[4px] border border-steel bg-timetable text-rail">
                    <Icon
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.8}
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold text-graphite">
                      {workspace.label}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-graphite/55">
                      {workspace.description}
                    </span>
                  </span>
                </Link>
              )
            })}
          </div>
        </section>

        <aside className="relative overflow-hidden rounded-[10px] border border-rail bg-rail p-6 text-white">
          <div aria-hidden="true" className="rail-grid absolute inset-0" />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[3px] bg-signal"
          />
          <div className="relative">
            <p className="font-mono text-[10px] font-medium tracking-[0.14em] text-white/55 uppercase">
              Available now
            </p>
            <h2 className="mt-2 text-[20px] leading-tight font-semibold tracking-[-0.02em]">
              Users & roles
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-white/65">
              Promote or demote any account between passenger, operator, and
              admin. This page is intentionally open to every signed-in account
              until the role guards are added.
            </p>

            <div className="mt-5 flex items-start gap-2.5 rounded-[6px] border border-white/10 bg-white/5 p-3">
              <ShieldCheck
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-signal"
                strokeWidth={1.9}
              />
              <p className="text-[12px] leading-relaxed text-white/70">
                Admin-only enforcement is tracked as a later step (
                <span className="font-mono text-[10px] text-white">
                  FR-AUTH-03
                </span>
                ).
              </p>
            </div>

            <Link
              href="/admin/users"
              className={cn(
                "mt-5 inline-flex h-10 items-center gap-2 rounded-[4px] bg-signal px-4 text-[13px] font-semibold text-white transition-colors hover:bg-signal-deep",
                focusRing
              )}
            >
              <LayoutDashboard
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.9}
              />
              Open role manager
              <ArrowRight
                aria-hidden="true"
                className="size-3.5"
                strokeWidth={1.9}
              />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
