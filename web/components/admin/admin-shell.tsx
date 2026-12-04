"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  LayoutDashboard,
  MapPin,
  Menu,
  ReceiptText,
  Route,
  ShieldCheck,
  Ticket,
  Train,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable"

type NavLink = {
  href: string
  label: string
  icon: LucideIcon
}

const NAV_GROUPS: { label: string | null; links: NavLink[] }[] = [
  {
    label: null,
    links: [{ href: "/admin", label: "Overview", icon: LayoutDashboard }],
  },
  {
    label: "Master data",
    links: [
      { href: "/admin/stations", label: "Stations", icon: MapPin },
      { href: "/admin/trains", label: "Trains", icon: Train },
      { href: "/admin/routes", label: "Routes", icon: Route },
      {
        href: "/admin/trips",
        label: "Trips & schedules",
        icon: CalendarDays,
      },
    ],
  },
  {
    label: "Operations",
    links: [
      { href: "/admin/operators", label: "Operators", icon: Users },
      { href: "/admin/bookings", label: "All bookings", icon: Ticket },
      {
        href: "/admin/reconciliation",
        label: "Manual refunds",
        icon: ReceiptText,
      },
      { href: "/admin/users", label: "Users & roles", icon: UserCog },
    ],
  },
  {
    label: "Field tools",
    links: [
      {
        href: "/operator",
        label: "Verify / manifest",
        icon: ShieldCheck,
      },
    ],
  },
]

const SECONDARY_LINKS: NavLink[] = [
  { href: "/dashboard", label: "My dashboard", icon: ArrowLeft },
  { href: "/", label: "Public site", icon: ExternalLink },
]

function isActive(pathname: string, href: string) {
  if (href === "/admin") {
    return pathname === "/admin"
  }

  return pathname === href || pathname.startsWith(`${href}/`)
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!menuOpen) {
      return
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false)
        menuButtonRef.current?.focus()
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

  return (
    <div className="min-h-[calc(100svh-72px)] bg-concourse">
      <div className="mx-auto flex w-full max-w-[1440px]">
        <aside className="sticky top-[72px] hidden h-[calc(100svh-72px)] w-[248px] shrink-0 overflow-y-auto border-r border-steel bg-timetable lg:block">
          <div className="px-4 py-6">
            <SidebarIdentity />
            <nav aria-label="Admin" className="mt-6">
              <AdminNav pathname={pathname} />
            </nav>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="border-b border-steel bg-timetable lg:hidden">
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
              <div className="min-w-0">
                <p className="font-mono text-[9px] font-medium tracking-[0.14em] text-signal uppercase">
                  Admin console
                </p>
                <p className="mt-0.5 truncate text-[13px] font-semibold text-graphite">
                  Operations & master data
                </p>
              </div>
              <button
                ref={menuButtonRef}
                type="button"
                aria-expanded={menuOpen}
                aria-controls="admin-mobile-navigation"
                onClick={() => setMenuOpen((open) => !open)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-2 rounded-[4px] border border-steel bg-timetable px-3 text-[12px] font-medium text-rail transition-colors hover:bg-concourse",
                  focusRing
                )}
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
              </button>
            </div>

            {menuOpen ? (
              <nav
                id="admin-mobile-navigation"
                aria-label="Admin mobile"
                className="border-t border-steel-soft px-4 py-4"
              >
                <AdminNav
                  pathname={pathname}
                  onNavigate={() => setMenuOpen(false)}
                />
              </nav>
            ) : null}
          </div>

          <main className="px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}

function SidebarIdentity() {
  return (
    <div>
      <p className="font-mono text-[9px] font-medium tracking-[0.14em] text-signal uppercase">
        Admin console
      </p>
      <p className="mt-1.5 text-[14px] leading-tight font-semibold text-graphite">
        RailExpress operations
      </p>
      <p className="mt-1 text-[11px] leading-relaxed text-graphite/50">
        Master data, bookings, and staff access
      </p>
    </div>
  )
}

function AdminNav({
  pathname,
  onNavigate,
}: {
  pathname: string
  onNavigate?: () => void
}) {
  return (
    <div className="space-y-5">
      {NAV_GROUPS.map((group, groupIndex) => (
        <div key={group.label ?? `group-${groupIndex}`}>
          {group.label ? (
            <p className="px-3 font-mono text-[9px] font-medium tracking-[0.14em] text-graphite/40 uppercase">
              {group.label}
            </p>
          ) : null}
          <div className={cn("space-y-0.5", group.label && "mt-2")}>
            {group.links.map((link) => (
              <AdminNavLink
                key={link.href}
                link={link}
                active={isActive(pathname, link.href)}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      ))}

      <div className="space-y-0.5 border-t border-steel-soft pt-3">
        {SECONDARY_LINKS.map((link) => (
          <AdminNavLink
            key={link.href}
            link={link}
            active={false}
            onNavigate={onNavigate}
            muted
          />
        ))}
      </div>
    </div>
  )
}

function AdminNavLink({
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
      <Icon
        aria-hidden="true"
        className="size-4 shrink-0"
        strokeWidth={1.8}
      />
      <span className="truncate">{link.label}</span>
    </Link>
  )
}
