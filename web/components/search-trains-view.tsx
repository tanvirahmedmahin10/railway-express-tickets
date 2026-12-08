"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  CircleAlert,
  Clock,
  Loader2,
  RotateCcw,
  TrainFront,
  Users,
} from "lucide-react"

import {
  SearchPanel,
  stationNameFromCode,
  type SearchCriteria,
} from "@/components/search-panel"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"
import { withNextParam } from "@/lib/auth-redirect"
import {
  formatScheduleDuration,
  formatTrainFare,
  isOvernightSchedule,
  STATUS_LABELS,
  type PublicTrainRecord,
} from "@/lib/trains"
import { cn } from "@/lib/utils"

type PublicTrainsResponse = {
  data?: PublicTrainRecord[]
  pagination?: {
    totalItems?: number
  }
  error?: {
    message?: string
  }
}

type SortOption = "departure" | "fare" | "name" | "capacity"

function buildApiUrl(criteria: SearchCriteria) {
  const params = new URLSearchParams()

  if (criteria.from) {
    params.set("from", criteria.from)
  }

  if (criteria.to) {
    params.set("to", criteria.to)
  }

  if (criteria.q.trim()) {
    params.set("q", criteria.q.trim())
  }

  const qs = params.toString()
  return qs ? `/api/v1/trains?${qs}` : "/api/v1/trains"
}

function trainBookingHref(trainId: string, criteria: SearchCriteria) {
  const params = new URLSearchParams()

  if (criteria.from.trim()) {
    params.set("from", criteria.from.trim())
  }

  if (criteria.to.trim()) {
    params.set("to", criteria.to.trim())
  }

  if (criteria.date) {
    params.set("date", criteria.date)
  }

  if (criteria.q.trim()) {
    params.set("q", criteria.q.trim())
  }

  const qs = params.toString()
  return qs ? `/trains/${trainId}?${qs}` : `/trains/${trainId}`
}

export function SearchTrainsView({
  initialFrom = "",
  initialTo = "",
  initialDate = "",
  initialQuery = "",
  autoLoad = false,
}: {
  initialFrom?: string
  initialTo?: string
  initialDate?: string
  initialQuery?: string
  autoLoad?: boolean
}) {
  const router = useRouter()
  const { data: session } = authClient.useSession()
  const isSignedIn = Boolean(session?.user)
  const [criteria, setCriteria] = useState<SearchCriteria>({
    from: initialFrom,
    to: initialTo,
    date: initialDate,
    q: initialQuery,
  })
  const [panelVersion, setPanelVersion] = useState(0)
  const [trains, setTrains] = useState<PublicTrainRecord[]>([])
  const [totalCount, setTotalCount] = useState<number | null>(null)
  const [sortBy, setSortBy] = useState<SortOption>("departure")
  const [activeOnly, setActiveOnly] = useState(false)
  const [requestToken, setRequestToken] = useState(autoLoad ? 1 : 0)
  const [loading, setLoading] = useState(autoLoad)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (requestToken === 0) {
      return
    }

    const controller = new AbortController()

    async function fetchFilteredTrains() {
      try {
        const response = await fetch(buildApiUrl(criteria), {
          cache: "no-store",
          signal: controller.signal,
        })
        const body = (await response
          .json()
          .catch(() => null)) as PublicTrainsResponse | null

        if (controller.signal.aborted) {
          return
        }

        if (!response.ok) {
          setError(body?.error?.message ?? "Could not load trains.")
          return
        }

        const loadedTrains = body?.data ?? []
        setTrains(loadedTrains)
        setTotalCount(body?.pagination?.totalItems ?? loadedTrains.length)
      } catch {
        if (!controller.signal.aborted) {
          setError(
            "Could not reach the server. Check your connection and try again."
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void fetchFilteredTrains()

    return () => controller.abort()
  }, [criteria, requestToken])

  function handleSearch(nextCriteria: SearchCriteria) {
    setCriteria(nextCriteria)
    setLoading(true)
    setError(null)
    setRequestToken((token) => token + 1)
  }

  function handleShowAll() {
    const empty: SearchCriteria = { from: "", to: "", date: "", q: "" }
    setCriteria(empty)
    setActiveOnly(false)
    setPanelVersion((version) => version + 1)
    setLoading(true)
    setError(null)
    setRequestToken((token) => token + 1)
    router.replace("/search?searched=1", { scroll: false })
  }

  const visibleTrains = useMemo(() => {
    const filtered = activeOnly
      ? trains.filter((train) => train.status === "ACTIVE")
      : trains

    return [...filtered].sort((a, b) => {
      if (sortBy === "fare") {
        return a.fareBdt - b.fareBdt || a.departureTime.localeCompare(b.departureTime)
      }

      if (sortBy === "name") {
        return a.name.localeCompare(b.name) || a.code.localeCompare(b.code)
      }

      if (sortBy === "capacity") {
        return b.seatCapacity - a.seatCapacity || a.name.localeCompare(b.name)
      }

      return (
        a.departureTime.localeCompare(b.departureTime) ||
        a.name.localeCompare(b.name)
      )
    })
  }, [trains, activeOnly, sortBy])

  const hasFilters = Boolean(
    criteria.from || criteria.to || criteria.q.trim() || activeOnly
  )

  const filterSummaryParts: string[] = []
  if (criteria.from || criteria.to) {
    const fromLabel = criteria.from
      ? stationNameFromCode(criteria.from)
      : "Any origin"
    const toLabel = criteria.to
      ? stationNameFromCode(criteria.to)
      : "Any destination"
    filterSummaryParts.push(`${fromLabel} → ${toLabel}`)
  }
  if (criteria.q.trim()) {
    filterSummaryParts.push(`Keyword: "${criteria.q.trim()}"`)
  }
  if (criteria.date) {
    filterSummaryParts.push(`Date: ${criteria.date} (BST)`)
  }

  return (
    <div className="space-y-6">
      <SearchPanel
        key={`${panelVersion}|${initialFrom}|${initialTo}|${initialDate}|${initialQuery}`}
        initialFrom={criteria.from}
        initialTo={criteria.to}
        initialDate={criteria.date}
        initialQuery={criteria.q}
        loading={loading}
        onSearch={handleSearch}
      />

      {error ? (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertTitle className="text-[13px] font-semibold">
            Could not load trains
          </AlertTitle>
          <AlertDescription className="text-[12px] leading-relaxed">
            {error}
          </AlertDescription>
        </Alert>
      ) : null}

      {loading ? (
        <div
          role="status"
          className="flex items-center gap-3 rounded-[10px] border border-steel bg-timetable px-5 py-4 text-[14px] text-graphite/75"
        >
          <Loader2
            aria-hidden="true"
            className="size-4 animate-spin text-signal"
          />
          Searching trains…
        </div>
      ) : totalCount !== null ? (
        <div className="space-y-4">
          <section
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-steel bg-timetable px-5 py-4"
          >
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-[6px] bg-signal-soft text-signal">
                <TrainFront
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={1.8}
                />
              </span>
              <div>
                <p className="font-mono text-[10px] font-medium tracking-[0.12em] text-graphite/55 uppercase">
                  Matching trains
                </p>
                <p className="mt-0.5 text-[18px] font-semibold tracking-[-0.02em] text-graphite tabular-nums">
                  {visibleTrains.length}{" "}
                  {visibleTrains.length === 1 ? "train" : "trains"} found
                  {activeOnly && visibleTrains.length !== totalCount ? (
                    <span className="ml-2 text-[12px] font-normal text-graphite/55">
                      (of {totalCount} total)
                    </span>
                  ) : null}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-graphite/55">
                  {filterSummaryParts.length > 0
                    ? filterSummaryParts.join(" · ")
                    : "All origins & destinations"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-medium text-graphite/75 select-none">
                <input
                  type="checkbox"
                  checked={activeOnly}
                  onChange={(event) => setActiveOnly(event.target.checked)}
                  className="size-4 rounded border-steel accent-signal"
                />
                Active only
              </label>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="sort-trains"
                  className="font-mono text-[10px] tracking-[0.1em] text-graphite/55 uppercase"
                >
                  Sort
                </label>
                <select
                  id="sort-trains"
                  value={sortBy}
                  onChange={(event) =>
                    setSortBy(event.target.value as SortOption)
                  }
                  className="h-8 rounded-[4px] border border-steel bg-concourse/50 px-2.5 text-[12px] font-medium text-graphite outline-none focus-visible:border-signal focus-visible:ring-2 focus-visible:ring-signal/20"
                >
                  <option value="departure">Departure time</option>
                  <option value="fare">Fare (lowest)</option>
                  <option value="name">Train name</option>
                  <option value="capacity">Seat capacity</option>
                </select>
              </div>

              {hasFilters ? (
                <Button
                  type="button"
                  variant="rail-outline"
                  size="sm"
                  onClick={handleShowAll}
                  className="h-8 gap-1.5 rounded-[4px] px-2.5 text-[12px]"
                >
                  <RotateCcw aria-hidden="true" className="size-3.5" />
                  Show all trains
                </Button>
              ) : null}
            </div>
          </section>

          {visibleTrains.length === 0 ? (
            <div className="rounded-[10px] border border-dashed border-steel bg-timetable p-10 text-center">
              <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-concourse text-graphite/45">
                <TrainFront
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={1.8}
                />
              </span>
              <p className="mt-4 text-[15px] font-semibold text-graphite">
                No trains match your search
              </p>
              <p className="mx-auto mt-1.5 max-w-[46ch] text-[13px] leading-relaxed text-graphite/60">
                Try a different partial station name, clear origin or
                destination to search all stations, or show every train.
              </p>
              {hasFilters ? (
                <Button
                  type="button"
                  variant="rail"
                  size="sm"
                  onClick={handleShowAll}
                  className="mt-5 h-9 gap-1.5 rounded-[4px] px-4 text-[13px]"
                >
                  <RotateCcw aria-hidden="true" className="size-3.5" />
                  Show all trains
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="space-y-3">
              {visibleTrains.map((train) => {
                const overnight = isOvernightSchedule(
                  train.departureTime,
                  train.arrivalTime
                )
                const duration = formatScheduleDuration(
                  train.departureTime,
                  train.arrivalTime
                )
                const rows = Math.ceil(train.seatCapacity / 4)
                const isActive = train.status === "ACTIVE"

                return (
                  <article
                    key={train.id}
                    className={cn(
                      "overflow-hidden rounded-[10px] border border-steel bg-timetable transition-colors hover:border-rail/50",
                      !isActive && "opacity-75"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-steel-soft bg-concourse/45 px-5 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-graphite">
                          {train.name}
                        </h2>
                        <Badge
                          variant="outline"
                          className="border-steel bg-timetable font-mono text-[10px] tracking-[0.06em] text-graphite/75"
                        >
                          #{train.code}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={cn(
                            "font-mono text-[9px] tracking-[0.08em] uppercase",
                            isActive
                              ? "border-signal/30 bg-signal-soft text-signal-deep"
                              : "border-steel bg-concourse text-graphite/55"
                          )}
                        >
                          {STATUS_LABELS[train.status]}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-graphite/60">
                        <span>
                          Single Class · {train.seatLayout.pattern} ({rows}{" "}
                          rows)
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-graphite/80 tabular-nums">
                          <Users
                            aria-hidden="true"
                            className="size-3.5 text-signal"
                          />
                          {train.seatCapacity} seats
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-5 px-5 py-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-6">
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] tracking-[0.1em] text-graphite/50 uppercase">
                            Departure (BST)
                          </p>
                          <p className="mt-1 font-mono text-[22px] leading-none font-semibold text-graphite tabular-nums">
                            {train.departureTime || "—"}
                          </p>
                          <p className="mt-1.5 truncate text-[14px] font-medium text-graphite/85">
                            {train.origin || "—"}
                          </p>
                        </div>

                        <div className="flex min-w-[110px] flex-col items-center text-center sm:min-w-[160px]">
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-graphite/70 tabular-nums">
                            <Clock
                              aria-hidden="true"
                              className="size-3 text-signal"
                            />
                            {duration}
                          </span>
                          <div
                            aria-hidden="true"
                            className="mt-2 flex w-full items-center"
                          >
                            <span className="size-2 shrink-0 rounded-full bg-rail" />
                            <span className="h-[2px] flex-1 bg-rail/30" />
                            <span className="size-2 shrink-0 rounded-full bg-signal" />
                          </div>
                          {overnight ? (
                            <span className="mt-1.5 font-mono text-[10px] font-medium tracking-[0.06em] text-signal-deep uppercase">
                              Overnight · +1 day
                            </span>
                          ) : (
                            <span className="mt-1.5 font-mono text-[10px] text-graphite/45">
                              Direct schedule
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 text-right">
                          <p className="font-mono text-[10px] tracking-[0.1em] text-graphite/50 uppercase">
                            Arrival (BST)
                          </p>
                          <p className="mt-1 font-mono text-[22px] leading-none font-semibold text-graphite tabular-nums">
                            {train.arrivalTime || "—"}
                            {overnight ? (
                              <span className="ml-1.5 align-top font-mono text-[11px] font-medium text-signal-deep">
                                +1d
                              </span>
                            ) : null}
                          </p>
                          <p className="mt-1.5 truncate text-[14px] font-medium text-graphite/85">
                            {train.destination || "—"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-steel-soft pt-4 lg:flex-col lg:items-end lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                        <div className="text-left lg:text-right">
                          <p className="font-mono text-[9px] tracking-[0.1em] text-graphite/50 uppercase">
                            Ticket price
                          </p>
                          <p className="mt-0.5 font-mono text-[18px] leading-none font-semibold text-graphite tabular-nums">
                            {formatTrainFare(train.fareBdt)}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-graphite/50">
                            per seat
                          </p>
                        </div>

                        {isActive ? (
                          <Link
                            href={(() => {
                              const bookingHref = trainBookingHref(
                                train.id,
                                criteria
                              )
                              return isSignedIn
                                ? bookingHref
                                : withNextParam("/login", bookingHref)
                            })()}
                            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[4px] bg-signal px-5 text-[13px] font-semibold text-white transition-colors hover:bg-signal-deep focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable focus-visible:outline-none lg:w-auto"
                          >
                            Book this train
                            <ArrowRight
                              aria-hidden="true"
                              className="size-4"
                            />
                          </Link>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            disabled
                            className="h-10 w-full cursor-not-allowed rounded-[4px] border-steel bg-concourse text-[13px] font-medium text-graphite/55 lg:w-auto"
                          >
                            Unavailable (Inactive)
                          </Button>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
