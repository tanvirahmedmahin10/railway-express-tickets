"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  UserCog,
} from "lucide-react"

import { UserAvatar } from "@/components/user-avatar"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable"

const PAGE_SIZE = 10

const ROLES = ["passenger", "operator", "admin"] as const

type Role = (typeof ROLES)[number]

const ROLE_LABEL: Record<Role, string> = {
  passenger: "Passenger",
  operator: "Operator",
  admin: "Admin",
}

const ROLE_BADGE: Record<Role, string> = {
  passenger: "border-steel bg-concourse text-graphite/70",
  operator: "border-signal/30 bg-signal-soft text-signal-deep",
  admin: "border-rail bg-rail text-white",
}

type AdminUser = {
  id: string
  name: string
  email: string
  role: Role
  image: string | null
  banned: boolean
  emailVerified: boolean
  createdAt: string | null
}

type Pagination = {
  page: number
  limit: number
  totalItems: number
  totalPages: number
  hasPrevPage: boolean
  hasNextPage: boolean
}

type UsersApiResponse = {
  data?: AdminUser[]
  pagination?: Pagination
  error?: { message?: string }
}

type RoleApiResponse = {
  data?: AdminUser
  error?: { message?: string }
}

const DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

function formatDate(value: string | null) {
  if (!value) {
    return "—"
  }

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "—" : DATE_FORMATTER.format(date)
}

export function UserRoleManager() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [drafts, setDrafts] = useState<Record<string, Role>>({})
  const [searchInput, setSearchInput] = useState("")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const [reloadToken, setReloadToken] = useState(0)
  const [loading, setLoading] = useState(true)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [unauthorized, setUnauthorized] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadUsers() {
      setLoading(true)
      setError(null)

      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      })

      if (query) {
        params.set("search", query)
      }

      try {
        const response = await fetch(
          `/api/v1/admin/users?${params.toString()}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        )
        const body = (await response
          .json()
          .catch(() => null)) as UsersApiResponse | null

        if (controller.signal.aborted) {
          return
        }

        if (!response.ok) {
          setUnauthorized(response.status === 401)
          setUsers([])
          setPagination(null)
          setError(body?.error?.message ?? "Could not load users.")
          return
        }

        setUnauthorized(false)
        setUsers(body?.data ?? [])
        setPagination(body?.pagination ?? null)
        setDrafts({})
      } catch {
        if (controller.signal.aborted) {
          return
        }

        setError("Could not reach the server. Try again.")
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadUsers()

    return () => controller.abort()
  }, [page, query, reloadToken])

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextQuery = searchInput.trim()

    setNotice(null)
    setError(null)

    if (nextQuery === query) {
      setPage(1)
      setReloadToken((token) => token + 1)
      return
    }

    setQuery(nextQuery)
    setPage(1)
  }

  function handleDraftChange(userId: string, role: Role) {
    setDrafts((current) => ({ ...current, [userId]: role }))
  }

  async function handleRoleChange(user: AdminUser) {
    const nextRole = drafts[user.id] ?? user.role

    if (nextRole === user.role || pendingId) {
      return
    }

    setPendingId(user.id)
    setError(null)
    setNotice(null)

    try {
      const response = await fetch(`/api/v1/admin/users/${user.id}/role`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      })
      const body = (await response
        .json()
        .catch(() => null)) as RoleApiResponse | null

      if (!response.ok || !body?.data) {
        setError(body?.error?.message ?? "Could not update the role.")
        return
      }

      const updated = body.data

      setUsers((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      )
      setDrafts((current) => {
        const next = { ...current }
        delete next[user.id]
        return next
      })
      setNotice(
        `${updated.name || updated.email} is now ${ROLE_LABEL[updated.role]}.`
      )
      // Roles live on the session payload, so re-read it; otherwise the navbar
      // and dashboard keep showing the role the page loaded with.
      authClient.$store.notify("$sessionSignal")
    } catch {
      setError("Could not reach the server. Try again.")
    } finally {
      setPendingId(null)
    }
  }

  function goToPage(nextPage: number) {
    setNotice(null)
    setError(null)
    setPage(nextPage)
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
          <span aria-hidden="true" className="size-1.5 bg-signal" />
          Admin / Access control
        </p>
        <h1 className="mt-2.5 text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-graphite sm:text-[36px]">
          Users & roles
        </h1>
        <p className="mt-2.5 max-w-[68ch] text-[14px] leading-relaxed text-graphite/65 sm:text-[15px]">
          Promote or demote an account between passenger, operator, and admin.
          Role changes apply the next time the affected user&apos;s session is
          read.
        </p>
      </header>

      <div className="flex items-start gap-3 rounded-[8px] border border-amber-300/70 bg-amber-50 p-4">
        <ShieldAlert
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-amber-700"
          strokeWidth={1.9}
        />
        <div>
          <p className="text-[13px] font-semibold text-amber-950">
            Temporary access
          </p>
          <p className="mt-1 text-[12px] leading-relaxed text-amber-900/80">
            This page is available to any signed-in account for now. Admin-only
            route and API guards will be added in the protection pass (
            <span className="font-mono text-[11px]">FR-AUTH-03</span>).
          </p>
        </div>
      </div>

      {unauthorized ? (
        <div className="rounded-[10px] border border-steel bg-timetable p-7 text-center shadow-[0_24px_60px_-50px_rgba(17,28,40,0.45)] sm:p-9">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-rail text-white">
            <UserCog
              aria-hidden="true"
              className="size-5"
              strokeWidth={1.8}
            />
          </span>
          <h2 className="mt-5 text-[22px] leading-tight font-semibold tracking-[-0.02em] text-graphite">
            Sign in to manage roles
          </h2>
          <p className="mx-auto mt-2 max-w-[48ch] text-[13px] leading-relaxed text-graphite/60">
            Role changes require an authenticated session. Sign-in is still
            being built, so use the passenger registration flow to create an
            account and continue.
          </p>
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <Link
              href="/register"
              className={cn(
                "inline-flex h-10 items-center justify-center rounded-[4px] bg-rail px-4 text-[13px] font-semibold text-white transition-colors hover:bg-rail-deep",
                focusRing
              )}
            >
              Create an account
            </Link>
            <Link
              href="/admin"
              className={cn(
                "inline-flex h-10 items-center justify-center rounded-[4px] border border-steel px-4 text-[13px] font-medium text-graphite/75 transition-colors hover:border-rail hover:text-rail",
                focusRing
              )}
            >
              Back to overview
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <form
              onSubmit={handleSearch}
              className="flex w-full max-w-[460px] items-center gap-2"
            >
              <div className="relative min-w-0 flex-1">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-graphite/35"
                  strokeWidth={1.9}
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search by name or email"
                  aria-label="Search users by name or email"
                  className={cn(
                    "h-10 w-full rounded-[4px] border border-steel bg-timetable pr-3 pl-9 text-[13px] text-graphite placeholder:text-graphite/35",
                    focusRing
                  )}
                />
              </div>
              <button
                type="submit"
                className={cn(
                  "inline-flex h-10 shrink-0 items-center rounded-[4px] bg-rail px-4 text-[13px] font-semibold text-white transition-colors hover:bg-rail-deep",
                  focusRing
                )}
              >
                Search
              </button>
            </form>

            <div className="flex items-center gap-2.5">
              <p
                aria-live="polite"
                className="font-mono text-[10px] font-medium tracking-[0.1em] text-graphite/45 uppercase"
              >
                {pagination
                  ? `${pagination.totalItems} ${pagination.totalItems === 1 ? "user" : "users"}`
                  : "Loading users"}
              </p>
              <button
                type="button"
                onClick={() => setReloadToken((token) => token + 1)}
                disabled={loading}
                aria-label="Refresh user list"
                className={cn(
                  "inline-flex size-10 items-center justify-center rounded-[4px] border border-steel bg-timetable text-graphite/60 transition-colors hover:border-rail hover:text-rail disabled:cursor-not-allowed disabled:opacity-60",
                  focusRing
                )}
              >
                <RefreshCw
                  aria-hidden="true"
                  className={cn("size-4", loading && "animate-spin")}
                  strokeWidth={1.8}
                />
              </button>
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[6px] border border-destructive/30 bg-destructive/5 p-3.5 text-destructive"
            >
              <AlertCircle
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={1.9}
              />
              <p className="text-[12px] leading-relaxed">{error}</p>
            </div>
          ) : null}

          {notice ? (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-[6px] border border-signal/30 bg-signal-soft p-3.5 text-signal-deep"
            >
              <CheckCircle2
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={1.9}
              />
              <p className="text-[12px] leading-relaxed">{notice}</p>
            </div>
          ) : null}

          <div
            aria-busy={loading}
            className={cn(
              "overflow-hidden rounded-[10px] border border-steel bg-timetable shadow-[0_20px_50px_-48px_rgba(17,28,40,0.4)]",
              loading && users.length > 0 && "opacity-70"
            )}
          >
            {loading && users.length === 0 ? (
              <LoadingState />
            ) : users.length === 0 ? (
              <EmptyState query={query} />
            ) : (
              <>
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full border-collapse text-left">
                    <caption className="sr-only">
                      RailExpress accounts and their current roles
                    </caption>
                    <thead>
                      <tr className="border-b border-steel bg-concourse/60">
                        <th
                          scope="col"
                          className="px-5 py-3 font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/50 uppercase"
                        >
                          User
                        </th>
                        <th
                          scope="col"
                          className="px-5 py-3 font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/50 uppercase"
                        >
                          Role
                        </th>
                        <th
                          scope="col"
                          className="px-5 py-3 font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/50 uppercase"
                        >
                          Status
                        </th>
                        <th
                          scope="col"
                          className="px-5 py-3 font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/50 uppercase"
                        >
                          Joined
                        </th>
                        <th
                          scope="col"
                          className="px-5 py-3 text-right font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/50 uppercase"
                        >
                          Change role
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => {
                        const draftRole = drafts[user.id] ?? user.role
                        const pending = pendingId === user.id

                        return (
                          <tr
                            key={user.id}
                            className="border-b border-steel-soft last:border-b-0"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <UserAvatar
                                  name={user.name || user.email}
                                  image={user.image}
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-[13px] font-semibold text-graphite">
                                    {user.name || "Unnamed account"}
                                  </p>
                                  <p className="truncate text-[11px] text-graphite/50">
                                    {user.email}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-4">
                              <RoleBadge role={user.role} />
                            </td>
                            <td className="px-5 py-4">
                              <StatusBadge banned={user.banned} />
                            </td>
                            <td className="px-5 py-4 font-mono text-[11px] text-graphite/55">
                              {formatDate(user.createdAt)}
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex items-center justify-end gap-2">
                                <select
                                  value={draftRole}
                                  onChange={(event) =>
                                    handleDraftChange(
                                      user.id,
                                      event.target.value as Role
                                    )
                                  }
                                  disabled={pendingId !== null}
                                  aria-label={`New role for ${user.name || user.email}`}
                                  className={cn(
                                    "h-9 rounded-[4px] border border-steel bg-timetable px-2 text-[12px] text-graphite",
                                    focusRing
                                  )}
                                >
                                  {ROLES.map((role) => (
                                    <option key={role} value={role}>
                                      {ROLE_LABEL[role]}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => handleRoleChange(user)}
                                  disabled={
                                    draftRole === user.role || pendingId !== null
                                  }
                                  className={cn(
                                    "inline-flex h-9 min-w-[76px] items-center justify-center gap-1.5 rounded-[4px] bg-rail px-3 text-[12px] font-semibold text-white transition-colors hover:bg-rail-deep disabled:cursor-not-allowed disabled:bg-steel-soft disabled:text-graphite/40",
                                    focusRing
                                  )}
                                >
                                  {pending ? (
                                    <Loader2
                                      aria-hidden="true"
                                      className="size-3.5 animate-spin"
                                    />
                                  ) : null}
                                  {pending ? "Saving" : "Update"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="divide-y divide-steel-soft lg:hidden">
                  {users.map((user) => {
                    const draftRole = drafts[user.id] ?? user.role
                    const pending = pendingId === user.id

                    return (
                      <div key={user.id} className="p-4">
                        <div className="flex items-start gap-3">
                          <UserAvatar
                            name={user.name || user.email}
                            image={user.image}
                            className="size-10"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold text-graphite">
                              {user.name || "Unnamed account"}
                            </p>
                            <p className="truncate text-[11px] text-graphite/50">
                              {user.email}
                            </p>
                          </div>
                          <RoleBadge role={user.role} />
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-steel-soft pt-3 text-[11px] text-graphite/50">
                          <StatusBadge banned={user.banned} />
                          <span aria-hidden="true">•</span>
                          <span>Joined {formatDate(user.createdAt)}</span>
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <select
                            value={draftRole}
                            onChange={(event) =>
                              handleDraftChange(
                                user.id,
                                event.target.value as Role
                              )
                            }
                            disabled={pendingId !== null}
                            aria-label={`New role for ${user.name || user.email}`}
                            className={cn(
                              "h-10 min-w-0 flex-1 rounded-[4px] border border-steel bg-timetable px-2 text-[12px] text-graphite",
                              focusRing
                            )}
                          >
                            {ROLES.map((role) => (
                              <option key={role} value={role}>
                                {ROLE_LABEL[role]}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleRoleChange(user)}
                            disabled={
                              draftRole === user.role || pendingId !== null
                            }
                            className={cn(
                              "inline-flex h-10 min-w-[86px] items-center justify-center gap-1.5 rounded-[4px] bg-rail px-3 text-[12px] font-semibold text-white transition-colors hover:bg-rail-deep disabled:cursor-not-allowed disabled:bg-steel-soft disabled:text-graphite/40",
                              focusRing
                            )}
                          >
                            {pending ? (
                              <Loader2
                                aria-hidden="true"
                                className="size-3.5 animate-spin"
                              />
                            ) : null}
                            {pending ? "Saving" : "Update"}
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </div>

          {pagination ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[12px] text-graphite/50">
                {pagination.totalItems === 0
                  ? "No accounts to show"
                  : `Showing ${(pagination.page - 1) * pagination.limit + 1}–${Math.min(
                      pagination.page * pagination.limit,
                      pagination.totalItems
                    )} of ${pagination.totalItems}`}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goToPage(pagination.page - 1)}
                  disabled={!pagination.hasPrevPage || loading}
                  className={cn(
                    "inline-flex h-9 items-center gap-1 rounded-[4px] border border-steel bg-timetable px-3 text-[12px] font-medium text-graphite/70 transition-colors hover:border-rail hover:text-rail disabled:cursor-not-allowed disabled:opacity-50",
                    focusRing
                  )}
                >
                  <ChevronLeft
                    aria-hidden="true"
                    className="size-3.5"
                    strokeWidth={1.9}
                  />
                  Previous
                </button>
                <span className="px-1 font-mono text-[10px] font-medium tracking-[0.08em] text-graphite/50 uppercase">
                  Page {pagination.page} of{" "}
                  {Math.max(pagination.totalPages, 1)}
                </span>
                <button
                  type="button"
                  onClick={() => goToPage(pagination.page + 1)}
                  disabled={!pagination.hasNextPage || loading}
                  className={cn(
                    "inline-flex h-9 items-center gap-1 rounded-[4px] border border-steel bg-timetable px-3 text-[12px] font-medium text-graphite/70 transition-colors hover:border-rail hover:text-rail disabled:cursor-not-allowed disabled:opacity-50",
                    focusRing
                  )}
                >
                  Next
                  <ChevronRight
                    aria-hidden="true"
                    className="size-3.5"
                    strokeWidth={1.9}
                  />
                </button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}

function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[3px] border px-2 py-1 font-mono text-[9px] font-medium tracking-[0.12em] uppercase",
        ROLE_BADGE[role]
      )}
    >
      {ROLE_LABEL[role]}
    </span>
  )
}

function StatusBadge({ banned }: { banned: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-1 text-[10px] font-medium",
        banned
          ? "border-destructive/25 bg-destructive/5 text-destructive"
          : "border-signal/25 bg-signal-soft/70 text-signal-deep"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          banned ? "bg-destructive" : "bg-signal"
        )}
      />
      {banned ? "Banned" : "Active"}
    </span>
  )
}

function LoadingState() {
  return (
    <div aria-hidden="true" className="space-y-3 p-5">
      {[0, 1, 2, 3].map((row) => (
        <div
          key={row}
          className="flex items-center gap-3 rounded-[6px] border border-steel-soft p-3"
        >
          <div className="size-8 animate-pulse rounded-full bg-steel-soft" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3 w-40 animate-pulse rounded bg-steel-soft" />
            <div className="h-2.5 w-56 animate-pulse rounded bg-steel-soft" />
          </div>
          <div className="h-8 w-24 animate-pulse rounded bg-steel-soft" />
        </div>
      ))}
    </div>
  )
}

function EmptyState({ query }: { query: string }) {
  return (
    <div className="p-10 text-center">
      <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-concourse text-graphite/45">
        <Search aria-hidden="true" className="size-4" strokeWidth={1.8} />
      </span>
      <p className="mt-4 text-[14px] font-semibold text-graphite">
        No accounts found
      </p>
      <p className="mx-auto mt-1.5 max-w-[40ch] text-[12px] leading-relaxed text-graphite/55">
        {query
          ? `No name or email matches “${query}”. Try a different search.`
          : "There are no user accounts to show yet."}
      </p>
    </div>
  )
}
