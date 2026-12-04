"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { LayoutDashboard, Loader2, LogOut, Menu, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { RailLogo } from "@/components/rail-logo"
import { UserAvatar } from "@/components/user-avatar"
import { authClient } from "@/lib/auth-client"
import { normalizeRole, type Role } from "@/lib/roles"
import { cn } from "@/lib/utils"

const PUBLIC_NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/search", label: "Search trains" },
] as const

// One workspace link, scoped to the signed-in role. Guests see the passenger
// entry point, which asks them to sign in.
const WORKSPACE_NAV_LINKS: Record<Role, { href: string; label: string }> = {
  passenger: { href: "/bookings", label: "My bookings" },
  operator: { href: "/operator", label: "Operator workspace" },
  admin: { href: "/admin", label: "Admin console" },
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable"

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href)
}

export function SiteHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const { data: session, isPending } = authClient.useSession()
  const user = session?.user
  const navLinks = [
    ...PUBLIC_NAV_LINKS,
    WORKSPACE_NAV_LINKS[normalizeRole(user?.role)],
  ]

  // In-app navigation closes the menu from each link's onClick handler.
  // Browser back/forward bypasses those handlers, so listen for popstate
  // while the menu is open instead of resetting state from a pathname effect.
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

async function handleSignOut() {
  if (signingOut) {
    return
  }

  setSigningOut(true)
  try {
    const { error } = await authClient.signOut()

    if (error) {
      return
    }

    setMenuOpen(false)
    router.replace("/")
    router.refresh()
  } finally {
    setSigningOut(false)
  }
}

  return (
    <header className="sticky top-0 z-50 border-b border-steel bg-timetable">
      <div className="mx-auto flex h-[72px] w-full max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8">
        <div className="flex min-w-0 items-center gap-8">
          <RailLogo />
          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 lg:flex"
          >
            {navLinks.map((link) => {
              const active = isActive(pathname, link.href)

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-[72px] items-center px-3.5 text-[14px] font-medium transition-colors",
                    active
                      ? "text-rail after:absolute after:inset-x-3.5 after:bottom-0 after:h-[2px] after:bg-signal"
                      : "text-graphite/70 hover:text-rail",
                    focusRing
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          {isPending ? (
            <div aria-hidden="true" className="flex items-center gap-2">
              <div className="h-9 w-24 animate-pulse rounded-[4px] bg-steel-soft" />
              <div className="size-8 animate-pulse rounded-full bg-steel-soft" />
              <div className="h-9 w-20 animate-pulse rounded-[4px] bg-steel-soft" />
            </div>
          ) : user ? (
            <>
              <Link
                href="/dashboard"
                aria-current={
                  isActive(pathname, "/dashboard") ? "page" : undefined
                }
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-[4px] px-3 text-[14px] font-medium transition-colors",
                  isActive(pathname, "/dashboard")
                    ? "bg-concourse text-rail"
                    : "text-graphite/75 hover:bg-concourse hover:text-rail",
                  focusRing
                )}
              >
                <LayoutDashboard
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.8}
                />
                Dashboard
              </Link>

              <span aria-hidden="true" className="mx-1 h-5 w-px bg-steel" />

              <div className="flex items-center gap-2.5">
                <UserAvatar name={user.name} image={user.image} />
                <div className="hidden leading-tight xl:block">
                  <p className="max-w-[11rem] truncate text-[13px] font-semibold text-graphite">
                    {user.name}
                  </p>
                  <p className="font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/50 uppercase">
                    {user.role ?? "passenger"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-[4px] px-3 text-[14px] font-medium text-graphite/75 transition-colors hover:bg-concourse hover:text-rail disabled:cursor-not-allowed disabled:opacity-60",
                  focusRing
                )}
              >
                {signingOut ? (
                  <Loader2
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                ) : (
                  <LogOut
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={1.8}
                  />
                )}
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(
                  "inline-flex h-10 items-center rounded-[4px] px-3 text-[14px] font-medium text-graphite/75 transition-colors hover:bg-concourse hover:text-rail",
                  focusRing
                )}
              >
                Login
              </Link>
              <span aria-hidden="true" className="h-5 w-px bg-steel" />
              <Link
                href="/register"
                className={cn(
                  "inline-flex h-10 items-center rounded-[4px] bg-rail px-5 text-[14px] font-semibold text-white transition-colors hover:bg-rail-deep",
                  focusRing
                )}
              >
                Register
              </Link>
            </>
          )}
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label={
            menuOpen ? "Close navigation menu" : "Open navigation menu"
          }
          onClick={() => setMenuOpen((open) => !open)}
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-[4px] border border-steel bg-timetable text-rail transition-colors hover:bg-concourse lg:hidden",
            focusRing
          )}
        >
          {menuOpen ? (
            <X className="size-5" strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <Menu className="size-5" strokeWidth={1.8} aria-hidden="true" />
          )}
        </button>
      </div>

      {menuOpen ? (
        <div
          id="mobile-navigation"
          className="border-t border-steel bg-timetable lg:hidden"
        >
          <nav
            aria-label="Mobile"
            className="mx-auto w-full max-w-[1200px] px-5 py-3 sm:px-8"
          >
            {navLinks.map((link) => {
              const active = isActive(pathname, link.href)

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex items-center justify-between border-b border-steel-soft py-3.5 text-[15px] transition-colors last:border-b-0",
                    active
                      ? "font-semibold text-rail"
                      : "font-medium text-graphite/75 hover:text-rail",
                    focusRing
                  )}
                >
                  <span>{link.label}</span>
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="size-1.5 rounded-full bg-signal"
                    />
                  ) : null}
                </Link>
              )
            })}

            {isPending ? (
              <div
                aria-hidden="true"
                className="flex items-center gap-3 border-t border-steel-soft pt-4 pb-2"
              >
                <div className="size-10 animate-pulse rounded-full bg-steel-soft" />
                <div className="space-y-2">
                  <div className="h-3 w-32 animate-pulse rounded bg-steel-soft" />
                  <div className="h-2.5 w-40 animate-pulse rounded bg-steel-soft" />
                </div>
              </div>
            ) : user ? (
              <div className="border-t border-steel-soft pt-4 pb-2">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    name={user.name}
                    image={user.image}
                    className="size-10"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-graphite">
                      {user.name}
                    </p>
                    <p className="truncate text-[12px] text-graphite/55">
                      {user.email}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-[3px] border border-steel px-2 py-1 font-mono text-[9px] font-medium tracking-[0.1em] text-signal uppercase">
                    {user.role ?? "passenger"}
                  </span>
                </div>

                <div className="mt-4 grid gap-2">
                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      "flex h-11 items-center gap-2.5 rounded-[4px] border border-steel px-3.5 text-[14px] font-medium text-graphite/80 transition-colors hover:border-rail hover:text-rail",
                      focusRing
                    )}
                  >
                    <LayoutDashboard
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.8}
                    />
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className={cn(
                      "flex h-11 items-center gap-2.5 rounded-[4px] border border-steel px-3.5 text-[14px] font-medium text-graphite/75 transition-colors hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-60",
                      focusRing
                    )}
                  >
                    {signingOut ? (
                      <Loader2
                        aria-hidden="true"
                        className="size-4 animate-spin"
                      />
                    ) : (
                      <LogOut
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.8}
                      />
                    )}
                    {signingOut ? "Signing out…" : "Sign out"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex gap-3 pt-4 pb-2">
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "inline-flex h-11 flex-1 items-center justify-center rounded-[4px] border border-steel text-[14px] font-medium text-graphite/80 transition-colors hover:border-rail hover:text-rail",
                    focusRing
                  )}
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "inline-flex h-11 flex-1 items-center justify-center rounded-[4px] bg-rail text-[14px] font-semibold text-white transition-colors hover:bg-rail-deep",
                    focusRing
                  )}
                >
                  Register
                </Link>
              </div>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  )
}
