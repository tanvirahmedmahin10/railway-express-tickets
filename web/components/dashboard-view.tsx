"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { MotionConfig, motion } from "motion/react"
import { useEffect, useState } from "react"
import {
  ArrowRight,
  CalendarDays,
  ExternalLink,
  LayoutDashboard,
  LogIn,
  MapPin,
  Menu,
  MessageSquare,
  ReceiptText,
  Route,
  Search,
  ShieldCheck,
  Ticket,
  Train,
  UserCog,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"

import { UserAvatar } from "@/components/user-avatar"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"
import { normalizeRole, type Role } from "@/lib/roles"
import { cn } from "@/lib/utils"

const ease = [0.16, 1, 0.3, 1] as const

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable"

type NavLink = {
  href: string
  label: string
  description: string
  icon: LucideIcon
}

type WorkspaceLink = NavLink & {
  /** Roles allowed to see this link. The page guard enforces the same rule. */
  roles: Role[]
}

const ALL_ROLES: Role[] = ["passenger", "operator", "admin"]

/**
 * Every dashboard destination in one table. The sidebar renders only the rows
 * whose `roles` include the signed-in role.
 */
const WORKSPACE_LINKS: WorkspaceLink[] = [
  {
    href: "/dashboard/chat",
    label: "Chat",
    description: "Ask about trains and bookings",
    icon: MessageSquare,
    roles: ALL_ROLES,
  },
  {
    href: "/search",
    label: "Search trains",
    description: "Find trips and seats",
    icon: Search,
    roles: ["passenger"],
  },
  {
    href: "/bookings",
    label: "My bookings",
    description: "Tickets and booking history",
    icon: Ticket,
    roles: ["passenger"],
  },
  {
    href: "/operator",
    label: "Operator workspace",
    description: "Counter booking, verify, manifest",
    icon: ShieldCheck,
    roles: ["operator", "admin"],
  },
  {
    href: "/operator/trains",
    label: "My trains",
    description: "Add and manage your fleet",
    icon: Train,
    roles: ["operator"],
  },
  {
    href: "/operator/bookings",
    label: "Bookings",
    description: "Full booking ledger",
    icon: Ticket,
    roles: ["operator", "admin"],
  },
  {
    href: "/admin",
    label: "Admin overview",
    description: "Confirmed-only KPIs",
    icon: LayoutDashboard,
    roles: ["admin"],
  },
  {
    href: "/admin/stations",
    label: "Stations",
    description: "Station master data",
    icon: MapPin,
    roles: ["admin"],
  },
  {
    href: "/admin/trains",
    label: "Trains",
    description: "Fleet and seat capacity",
    icon: Train,
    roles: ["admin"],
  },
  {
    href: "/admin/routes",
    label: "Routes",
    description: "Stops and leg fares",
    icon: Route,
    roles: ["admin"],
  },
  {
    href: "/admin/trips",
    label: "Trips & schedules",
    description: "Scheduled departures",
    icon: CalendarDays,
    roles: ["admin"],
  },
  {
    href: "/admin/operators",
    label: "Operators",
    description: "Provision and disable accounts",
    icon: Users,
    roles: ["admin"],
  },
  {
    href: "/admin/bookings",
    label: "All bookings",
    description: "Search the full ledger",
    icon: Ticket,
    roles: ["admin"],
  },
  {
    href: "/admin/users",
    label: "Users & roles",
    description: "Switch account roles",
    icon: UserCog,
    roles: ["admin"],
  },
  {
    href: "/admin/reconciliation",
    label: "Manual refunds",
    description: "Reconcile flagged payments",
    icon: ReceiptText,
    roles: ["admin"],
  },
  {
    href: "/profile",
    label: "Profile",
    description: "Name, email, and account",
    icon: UserRound,
    roles: ALL_ROLES,
  },
]

const WORKSPACE_COPY: Record<Role, { title: string; description: string }> = {
  passenger: {
    title: "Passenger workspace",
    description:
      "Search trips, manage your bookings, and keep your profile up to date.",
  },
  operator: {
    title: "Operator workspace",
    description:
      "Counter bookings, PNR verification, and trip manifests are grouped into one operations workspace.",
  },
  admin: {
    title: "Admin workspace",
    description:
      "Master data, operator provisioning, the booking ledger, and manual refund reconciliation live here.",
  },
}

export function DashboardView() {
  const { data: session, isPending } = authClient.useSession()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const user = session?.user

  useEffect(() => {
    if (!menuOpen) {
      return
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false)
      }
    }

    function onPopState() {
      setMenuOpen(false)
    }

    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("popstate", onPopState)

    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("popstate", onPopState)
    }
  }, [menuOpen])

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
              href="/login?next=/dashboard"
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
  const workspace = {
    ...WORKSPACE_COPY[role],
    links: WORKSPACE_LINKS.filter((link) => link.roles.includes(role)),
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-[1240px]">
        <div className="lg:flex lg:items-start">
          <aside className="sticky top-[72px] hidden h-[calc(100svh-72px)] w-[248px] shrink-0 overflow-y-auto border-r border-steel bg-timetable lg:block">
            <div className="px-4 py-7">
              <SidebarIdentity user={user} role={role} />
              <nav aria-label="Dashboard" className="mt-6">
                <DashboardNav
                  workspace={workspace}
                  pathname={pathname}
                />
              </nav>
            </div>
          </aside>

          <div className="min-w-0 flex-1">
            <div className="border-b border-steel bg-timetable lg:hidden">
              <div className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
                <div className="min-w-0">
                  <p className="font-mono text-[9px] font-medium tracking-[0.14em] text-signal uppercase">
                    {workspace.title}
                  </p>
                  <p className="mt-0.5 truncate text-[13px] font-semibold text-graphite">
                    {user.name}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="rail-outline"
                  size="sm"
                  aria-expanded={menuOpen}
                  aria-controls="dashboard-mobile-navigation"
                  onClick={() => setMenuOpen((open) => !open)}
                  className="h-9 shrink-0 gap-2 rounded-[4px] px-3 text-[12px]"
                >
                  {menuOpen ? (
                    <X aria-hidden="true" className="size-4" strokeWidth={1.8} />
                  ) : (
                    <Menu
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.8}
                    />
                  )}
                  {menuOpen ? "Close" : "Menu"}
                </Button>
              </div>

              {menuOpen ? (
                <nav
                  id="dashboard-mobile-navigation"
                  aria-label="Dashboard mobile"
                  className="border-t border-steel-soft px-4 py-4"
                >
                  <DashboardNav
                    workspace={workspace}
                    pathname={pathname}
                    onNavigate={() => setMenuOpen(false)}
                  />
                </nav>
              ) : null}
            </div>

            <div className="px-5 py-8 sm:px-8 lg:px-9 lg:py-10">
              <motion.div
                initial={{ y: 12 }}
                animate={{ y: 0 }}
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
                  Your account details and everything available to your {role}{" "}
                  role are grouped below.
                </p>
              </motion.div>

              <div className="mt-8 grid gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
                <motion.section
                  initial={{ y: 14 }}
                  animate={{ y: 0 }}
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

                  <dl className="mt-7 grid gap-5 border-t border-steel-soft pt-6 sm:grid-cols-2">
                    <div>
                      <dt className="font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/45 uppercase">
                        Sign-in
                      </dt>
                      <dd className="mt-1.5 text-[13px] text-graphite/75">
                        Email &amp; password
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/45 uppercase">
                        Role access
                      </dt>
                      <dd className="mt-1.5 text-[13px] text-graphite/75">
                        {workspace.links.length} workspace links
                      </dd>
                    </div>
                  </dl>
                </motion.section>

                <motion.aside
                  initial={{ y: 14 }}
                  animate={{ y: 0 }}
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
                        <span className="font-semibold text-white">{role}</span>{" "}
                        role.
                      </p>
                    </div>

                    <Link
                      href={workspace.links[0].href}
                      className={cn(
                        "mt-5 inline-flex h-10 items-center gap-2 rounded-[4px] bg-signal px-4 text-[13px] font-semibold text-white transition-colors hover:bg-signal-deep",
                        focusRing
                      )}
                    >
                      {workspace.links[0].label}
                      <ArrowRight
                        aria-hidden="true"
                        className="size-3.5"
                        strokeWidth={1.9}
                      />
                    </Link>
                  </div>
                </motion.aside>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  )
}

function SidebarIdentity({
  user,
  role,
}: {
  user: { name: string; email: string; image?: string | null }
  role: Role
}) {
  return (
    <div>
      <p className="font-mono text-[9px] font-medium tracking-[0.14em] text-signal uppercase">
        Dashboard
      </p>
      <div className="mt-4 flex items-center gap-3">
        <UserAvatar name={user.name} image={user.image} className="size-10" />
        <div className="min-w-0">
          <p className="truncate text-[13px] leading-tight font-semibold text-graphite">
            {user.name}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-graphite/50">
            {user.email}
          </p>
        </div>
      </div>
      <span className="mt-3 inline-flex items-center rounded-[3px] border border-signal/25 bg-signal-soft px-2 py-1 font-mono text-[9px] font-medium tracking-[0.12em] text-signal uppercase">
        {role}
      </span>
    </div>
  )
}

function DashboardNav({
  workspace,
  pathname,
  onNavigate,
}: {
  workspace: { title: string; links: WorkspaceLink[] }
  pathname: string
  onNavigate?: () => void
}) {
  const links: NavLink[] = [
    {
      href: "/dashboard",
      label: "Dashboard",
      description: "Account overview",
      icon: LayoutDashboard,
    },
    ...workspace.links,
  ]

  return (
    <div className="space-y-4">
      <div>
        <p className="px-3 font-mono text-[9px] font-medium tracking-[0.14em] text-graphite/40 uppercase">
          {workspace.title}
        </p>
        <div className="mt-2 space-y-0.5">
          {links.map((link) => (
            <DashboardNavLink
              key={link.href}
              link={link}
              active={pathname === link.href}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </div>

      <div className="space-y-0.5 border-t border-steel-soft pt-3">
        <DashboardNavLink
          link={{
            href: "/",
            label: "Public site",
            description: "Back to RailExpress",
            icon: ExternalLink,
          }}
          active={false}
          onNavigate={onNavigate}
          muted
        />
      </div>
    </div>
  )
}

function DashboardNavLink({
  link,
  active,
  onNavigate,
  muted = false,
}: {
  link: NavLink
  active: boolean
  onNavigate?: () => void
  muted?: boolean
}) {
  const Icon = link.icon

  return (
    <Link
      href={link.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-10 items-center gap-2.5 rounded-[4px] pr-2.5 pl-3 text-[13px] font-medium transition-colors",
        active
          ? "bg-concourse text-rail after:absolute after:inset-y-1.5 after:left-0 after:w-[2px] after:bg-signal"
          : muted
            ? "text-graphite/50 hover:bg-concourse hover:text-rail"
            : "text-graphite/65 hover:bg-concourse hover:text-rail",
        focusRing
      )}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.8} />
      <span className="truncate">{link.label}</span>
    </Link>
  )
}

function DashboardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-[1240px] px-5 py-10 sm:px-8 lg:py-14"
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
