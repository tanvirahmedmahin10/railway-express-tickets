"use client"

import Link from "next/link"
import { MotionConfig, motion } from "motion/react"
import {
  ArrowRight,
  CalendarDays,
  LayoutDashboard,
  LogIn,
  MapPin,
  ReceiptText,
  Route,
  Search,
  ShieldCheck,
  Ticket,
  Train,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react"

import { UserAvatar } from "@/components/user-avatar"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

const ease = [0.16, 1, 0.3, 1] as const

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable"

type Role = "passenger" | "operator" | "admin"

type RoleLink = {
  href: string
  label: string
  description: string
  icon: LucideIcon
}

/**
 * Placeholder destinations for each role. The pages themselves are not built
 * yet; these links follow the route map in docs/07-ui-ux.md §2.1.
 */
const ROLE_WORKSPACES: Record<
  Role,
  { title: string; description: string; links: RoleLink[] }
> = {
  passenger: {
    title: "Passenger workspace",
    description:
      "Search trips, manage your bookings, and keep your profile up to date.",
    links: [
      {
        href: "/search",
        label: "Search trains",
        description: "Find trips and seats",
        icon: Search,
      },
      {
        href: "/bookings",
        label: "My bookings",
        description: "Tickets and booking history",
        icon: Ticket,
      },
      {
        href: "/profile",
        label: "Profile",
        description: "Name, email, and account",
        icon: UserRound,
      },
    ],
  },
  operator: {
    title: "Operator workspace",
    description:
      "Counter bookings, PNR verification, and trip manifests are grouped into one operations workspace.",
    links: [
      {
        href: "/operator",
        label: "Operator workspace",
        description: "Counter booking, verify, manifest",
        icon: ShieldCheck,
      },
      {
        href: "/search",
        label: "Search trains",
        description: "Find trips and seats",
        icon: Search,
      },
      {
        href: "/profile",
        label: "Profile",
        description: "Name, email, and account",
        icon: UserRound,
      },
    ],
  },
  admin: {
    title: "Admin workspace",
    description:
      "Master data, operator provisioning, the booking ledger, and manual refund reconciliation live here.",
    links: [
      {
        href: "/admin",
        label: "Overview",
        description: "Confirmed-only KPIs",
        icon: LayoutDashboard,
      },
      {
        href: "/admin/stations",
        label: "Stations",
        description: "Station master data",
        icon: MapPin,
      },
      {
        href: "/admin/trains",
        label: "Trains",
        description: "Fleet and seat capacity",
        icon: Train,
      },
      {
        href: "/admin/routes",
        label: "Routes",
        description: "Stops and leg fares",
        icon: Route,
      },
      {
        href: "/admin/trips",
        label: "Trips & schedules",
        description: "Scheduled departures",
        icon: CalendarDays,
      },
      {
        href: "/admin/operators",
        label: "Operators",
        description: "Provision and disable accounts",
        icon: Users,
      },
      {
        href: "/admin/bookings",
        label: "All bookings",
        description: "Search the full ledger",
        icon: Ticket,
      },
      {
        href: "/admin/reconciliation",
        label: "Manual refunds",
        description: "Reconcile flagged payments",
        icon: ReceiptText,
      },
      {
        href: "/operator",
        label: "Verify / manifest",
        description: "Check PNRs and passenger lists",
        icon: ShieldCheck,
      },
      {
        href: "/profile",
        label: "Profile",
        description: "Name, email, and account",
        icon: UserRound,
      },
    ],
  },
}

function normalizeRole(role: string | null | undefined): Role {
  return role === "admin" || role === "operator" ? role : "passenger"
}

export function DashboardView() {
  const { data: session, isPending } = authClient.useSession()
  const user = session?.user

  if (isPending) {
    return <DashboardSkeleton />
  }

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-[560px] px-5 py-14 sm:px-8">
        <div className="rounded-[10px] border border-steel bg-timetable p-7 text-center shadow-[0_24px_60px_-44px_rgba(17,28,40,0.5)] sm:p-9">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-rail text-white">
            <LayoutDashboard
              aria-hidden="true"
              className="size-5"
              strokeWidth={1.8}
            />
          </span>
          <h1 className="mt-5 text-[24px] leading-tight font-semibold tracking-[-0.025em] text-graphite sm:text-[26px]">
            Sign in to view your dashboard
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-graphite/65">
            Your dashboard keeps your account details, bookings, and
            role-specific tools in one place.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link
              href="/login"
              className={cn(
                "inline-flex h-11 items-center justify-center gap-2 rounded-[4px] bg-rail px-5 text-[14px] font-semibold text-white transition-colors hover:bg-rail-deep",
                focusRing
              )}
            >
              <LogIn aria-hidden="true" className="size-4" strokeWidth={1.9} />
              Sign in
              <ArrowRight
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.9}
              />
            </Link>
            <Link
              href="/register"
              className={cn(
                "inline-flex h-11 items-center justify-center rounded-[4px] border border-steel px-5 text-[14px] font-medium text-graphite/80 transition-colors hover:border-rail hover:text-rail",
                focusRing
              )}
            >
              Create account
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const firstName = user.name.trim().split(/\s+/)[0] || user.name
  const role = normalizeRole(user.role)
  const workspace = ROLE_WORKSPACES[role]

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 lg:py-14">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease }}
        >
          <p className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
            <span aria-hidden="true" className="size-1.5 bg-signal" />
            Dashboard / {role}
          </p>
          <h1 className="mt-2.5 text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-graphite sm:text-[36px]">
            Welcome back, {firstName}.
          </h1>
          <p className="mt-2.5 max-w-[62ch] text-[14px] leading-relaxed text-graphite/65 sm:text-[15px]">
            Your account details and everything available to your {role} role
            are grouped below.
          </p>
        </motion.div>

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease }}
            className="rounded-[10px] border border-steel bg-timetable p-6 shadow-[0_20px_50px_-46px_rgba(17,28,40,0.5)] sm:p-7"
          >
            <div className="flex flex-wrap items-center gap-4">
              <UserAvatar
                name={user.name}
                image={user.image}
                className="size-16"
              />
              <div className="min-w-0">
                <h2 className="truncate text-[20px] leading-tight font-semibold tracking-[-0.02em] text-graphite">
                  {user.name}
                </h2>
                <p className="mt-0.5 truncate text-[13px] text-graphite/60">
                  {user.email}
                </p>
                <span className="mt-2 inline-flex items-center rounded-[3px] border border-signal/25 bg-signal-soft px-2 py-1 font-mono text-[9px] font-medium tracking-[0.12em] text-signal uppercase">
                  {role}
                </span>
              </div>
            </div>

            <div className="mt-7 border-t border-steel-soft pt-6">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="font-mono text-[10px] font-medium tracking-[0.12em] text-graphite/60 uppercase">
                  What you can do
                </p>
                <p className="font-mono text-[9px] font-medium tracking-[0.1em] text-graphite/40 uppercase">
                  {workspace.links.length} links
                </p>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {workspace.links.map((link) => (
                  <QuickLink key={link.href} {...link} />
                ))}
              </div>
            </div>
          </motion.section>

          <motion.aside
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.16, ease }}
            className="relative overflow-hidden rounded-[10px] border border-rail bg-rail p-6 text-white"
          >
            <div aria-hidden="true" className="rail-grid absolute inset-0" />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[3px] bg-signal"
            />
            <div className="relative">
              <p className="font-mono text-[10px] font-medium tracking-[0.14em] text-white/55 uppercase">
                Role access
              </p>
              <h2 className="mt-2 text-[20px] leading-tight font-semibold tracking-[-0.02em]">
                {workspace.title}
              </h2>
              <p className="mt-2 text-[13px] leading-relaxed text-white/65">
                {workspace.description}
              </p>
              <div className="mt-5 flex items-start gap-2.5 rounded-[6px] border border-white/10 bg-white/5 p-3">
                <ShieldCheck
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-signal"
                  strokeWidth={1.9}
                />
                <p className="text-[12px] leading-relaxed text-white/70">
                  This account currently has the{" "}
                  <span className="font-semibold text-white">{role}</span> role.
                </p>
              </div>
            </div>
          </motion.aside>
        </div>
      </div>
    </MotionConfig>
  )
}

function QuickLink({
  href,
  icon: Icon,
  label,
  description,
}: {
  href: string
  icon: LucideIcon
  label: string
  description: string
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group/link flex items-center gap-3 rounded-[6px] border border-steel-soft bg-concourse/60 p-3 transition-colors hover:border-signal/40 hover:bg-signal-soft/60",
        focusRing
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[4px] border border-steel bg-timetable text-rail">
        <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-graphite">
          {label}
        </span>
        <span className="block text-[11px] text-graphite/55">
          {description}
        </span>
      </span>
      <ArrowRight
        aria-hidden="true"
        className="ml-auto size-3.5 shrink-0 text-graphite/30 transition-transform group-hover/link:translate-x-0.5 group-hover/link:text-signal"
      />
    </Link>
  )
}

function DashboardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 lg:py-14"
    >
      <div className="h-3 w-32 animate-pulse rounded bg-steel-soft" />
      <div className="mt-3 h-9 w-72 animate-pulse rounded bg-steel-soft" />
      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="h-64 animate-pulse rounded-[10px] bg-steel-soft" />
        <div className="h-64 animate-pulse rounded-[10px] bg-steel-soft" />
      </div>
    </div>
  )
}
