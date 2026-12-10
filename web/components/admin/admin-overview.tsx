"use client"

import { useEffect, useMemo, useState } from "react"
import {
  AlertCircle,
  CalendarClock,
  IndianRupee,
  RefreshCw,
  Ticket,
  TrendingUp,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable"

const RANGE_OPTIONS = [7, 14, 30, 90] as const

const STATUS_ORDER = ["PAID", "UNPAID", "CANCELLED", "FAILED"] as const

type BookingStatus = (typeof STATUS_ORDER)[number]

const STATUS_META: Record<
  BookingStatus,
  { label: string; dot: string; bar: string; text: string }
> = {
  PAID: {
    label: "Paid",
    dot: "bg-signal",
    bar: "bg-signal",
    text: "text-signal-deep",
  },
  UNPAID: {
    label: "Unpaid",
    dot: "bg-steel",
    bar: "bg-steel",
    text: "text-graphite/65",
  },
  CANCELLED: {
    label: "Cancelled",
    dot: "bg-graphite/30",
    bar: "bg-graphite/30",
    text: "text-graphite/55",
  },
  FAILED: {
    label: "Failed",
    dot: "bg-red-600",
    bar: "bg-red-600/70",
    text: "text-red-700",
  },
}

type StatusSlice = {
  status: BookingStatus
  bookings: number
  seats: number
  revenueBdt: number
}

type SalesPoint = {
  date: string
  bookings: number
  seats: number
  revenueBdt: number
}

type TopTrain = {
  trainId: string
  trainCode: string
  trainName: string
  bookings: number
  seats: number
  revenueBdt: number
}

type UpcomingDay = {
  travelDate: string
  bookings: number
  seats: number
}

type UpcomingDeparture = {
  travelDate: string
  trainId: string
  trainCode: string
  trainName: string
  bookings: number
  seats: number
}

type DashboardOverview = {
  range: {
    days: number
    fromDate: string
    toDate: string
    upcomingWindowDays: number
  }
  kpis: {
    totalBookings: number
    paidBookings: number
    unpaidBookings: number
    cancelledBookings: number
    failedBookings: number
    seatsSold: number
    revenueBdt: number
    averageBookingValueBdt: number
    conversionRatePct: number
    upcomingSeats: number
    upcomingDepartures: number
    activeTrains: number
    inactiveTrains: number
  }
  statusMix: StatusSlice[]
  salesTrend: SalesPoint[]
  topTrains: TopTrain[]
  upcomingDays: UpcomingDay[]
  upcoming: UpcomingDeparture[]
  users: {
    total: number
    passenger: number
    operator: number
    admin: number
    banned: number
  }
}

type DashboardApiResponse = {
  data?: DashboardOverview
  error?: { message?: string }
}

const BDT_FORMATTER = new Intl.NumberFormat("en-US")

function formatBdt(value: number) {
  return `${BDT_FORMATTER.format(value)} BDT`
}

function formatCount(value: number, singular: string, plural = `${singular}s`) {
  return `${BDT_FORMATTER.format(value)} ${value === 1 ? singular : plural}`
}

const DAY_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
})

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
})

function toUtcDate(value: string) {
  return new Date(`${value}T00:00:00Z`)
}

function formatDay(value: string) {
  const date = toUtcDate(value)
  return Number.isNaN(date.getTime()) ? value : DAY_FORMATTER.format(date)
}

function formatWeekday(value: string) {
  const date = toUtcDate(value)
  return Number.isNaN(date.getTime()) ? "" : WEEKDAY_FORMATTER.format(date)
}

export function AdminOverview() {
  const [days, setDays] = useState<number>(14)
  const [overview, setOverview] = useState<DashboardOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadOverview() {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(
          `/api/v1/admin/dashboard?days=${days}&topN=5`,
          { cache: "no-store", signal: controller.signal }
        )
        const body = (await response
          .json()
          .catch(() => null)) as DashboardApiResponse | null

        if (controller.signal.aborted) {
          return
        }

        if (!response.ok || !body?.data) {
          setOverview(null)
          setError(
            response.status === 401
              ? "Sign in again to load the operations overview."
              : (body?.error?.message ?? "Could not load dashboard metrics.")
          )
          return
        }

        setOverview(body.data)
      } catch {
        if (!controller.signal.aborted) {
          setError("Could not reach the server. Try again.")
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadOverview()

    return () => controller.abort()
  }, [days, reloadToken])

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
            <span aria-hidden="true" className="size-1.5 bg-signal" />
            Admin / Overview
          </p>
          <h1 className="mt-2.5 text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-graphite sm:text-[36px]">
            Operations overview
          </h1>
          <p className="mt-2.5 max-w-[68ch] text-[14px] leading-relaxed text-graphite/65 sm:text-[15px]">
            Live booking, revenue, and demand signals. Revenue and seats sold
            count paid bookings only; unpaid bookings are tracked separately.
            The demand panels include both so committed and pending load stays
            visible.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Trend range"
            className="inline-flex rounded-[4px] border border-steel bg-timetable p-0.5"
          >
            {RANGE_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={days === option}
                onClick={() => setDays(option)}
                className={cn(
                  "h-8 rounded-[3px] px-2.5 font-mono text-[11px] font-medium transition-colors",
                  days === option
                    ? "bg-rail text-white"
                    : "text-graphite/55 hover:text-rail",
                  focusRing
                )}
              >
                {option}d
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setReloadToken((token) => token + 1)}
            disabled={loading}
            aria-label="Refresh dashboard metrics"
            className={cn(
              "inline-flex size-9 items-center justify-center rounded-[4px] border border-steel bg-timetable text-graphite/60 transition-colors hover:border-rail hover:text-rail disabled:cursor-not-allowed disabled:opacity-60",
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
      </header>

      {error ? (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-[6px] border border-red-700/30 bg-red-700/5 p-3.5 text-red-700"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={1.9}
            />
            <p className="text-[12px] leading-relaxed">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => setReloadToken((token) => token + 1)}
            className={cn(
              "shrink-0 rounded-[3px] border border-red-700/30 px-2.5 py-1 text-[11px] font-semibold",
              focusRing
            )}
          >
            Retry
          </button>
        </div>
      ) : null}

      {loading && !overview ? (
        <OverviewSkeleton />
      ) : overview ? (
        <OverviewBody overview={overview} />
      ) : null}
    </div>
  )
}

function OverviewBody({ overview }: { overview: DashboardOverview }) {
  const { kpis, range } = overview

  const orderedStatus = useMemo(
    () =>
      STATUS_ORDER.map((status) =>
        overview.statusMix.find((slice) => slice.status === status)
      ).filter((slice): slice is StatusSlice => Boolean(slice)),
    [overview.statusMix]
  )

  const unpaidValue =
    overview.statusMix.find((slice) => slice.status === "UNPAID")?.revenueBdt ?? 0

  const seatsPerBooking =
    kpis.paidBookings > 0
      ? (kpis.seatsSold / kpis.paidBookings).toFixed(1)
      : "0.0"

  return (
    <>
      <section
        aria-label="Overview metrics"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiTile
          accent
          icon={IndianRupee}
          label="Paid revenue"
          value={formatBdt(kpis.revenueBdt)}
          note={`${formatCount(kpis.paidBookings, "paid booking")} · ${formatBdt(
            kpis.averageBookingValueBdt
          )} avg`}
        />
        <KpiTile
          icon={Ticket}
          label="Paid bookings"
          value={BDT_FORMATTER.format(kpis.paidBookings)}
          note={`${kpis.conversionRatePct}% of ${formatCount(
            kpis.totalBookings,
            "booking"
          )}`}
        />
        <KpiTile
          icon={TrendingUp}
          label="Seats sold"
          value={BDT_FORMATTER.format(kpis.seatsSold)}
          note={`${seatsPerBooking} seats per paid booking`}
        />
        <KpiTile
          icon={CalendarClock}
          label="Upcoming departures"
          value={BDT_FORMATTER.format(kpis.upcomingDepartures)}
          note={`${formatCount(
            kpis.upcomingSeats,
            "seat"
          )} booked for the next ${range.upcomingWindowDays} days (paid + unpaid)`}
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <Panel
          eyebrow={`Last ${range.days} days`}
          title="Paid revenue trend"
          aside={
            <TrendSummary points={overview.salesTrend} />
          }
        >
          <SalesTrendChart points={overview.salesTrend} />
        </Panel>

        <Panel
          eyebrow="All time"
          title="Booking status mix"
          aside={formatCount(kpis.totalBookings, "booking")}
        >
          <StatusMix
            slices={orderedStatus}
            totalBookings={kpis.totalBookings}
            unpaidValue={unpaidValue}
          />
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <Panel eyebrow="By paid revenue" title="Top trains">
          <TopTrains trains={overview.topTrains} />
        </Panel>

        <Panel
          eyebrow={`Next ${range.upcomingWindowDays} days`}
          title="Boarding-date demand"
          aside={`${formatCount(kpis.upcomingSeats, "seat")} (paid + unpaid)`}
        >
          <UpcomingDemand
            days={overview.upcomingDays}
            departures={overview.upcoming}
          />
        </Panel>
      </section>

      <section aria-label="System snapshot">
        <dl className="flex flex-wrap gap-px overflow-hidden rounded-[10px] border border-steel bg-steel-soft">
          <SnapshotItem label="Active trains" value={kpis.activeTrains} />
          <SnapshotItem label="Inactive trains" value={kpis.inactiveTrains} />
          <SnapshotItem label="Accounts" value={overview.users.total} />
          <SnapshotItem label="Passengers" value={overview.users.passenger} />
          <SnapshotItem label="Operators" value={overview.users.operator} />
          <SnapshotItem label="Admins" value={overview.users.admin} />
          <SnapshotItem
            label="Banned"
            value={overview.users.banned}
            tone={overview.users.banned > 0 ? "danger" : "default"}
          />
        </dl>
      </section>
    </>
  )
}

function KpiTile({
  label,
  value,
  note,
  icon: Icon,
  accent = false,
}: {
  label: string
  value: string
  note: string
  icon: LucideIcon
  accent?: boolean
}) {
  return (
    <div className="relative overflow-hidden rounded-[10px] border border-steel bg-timetable p-5">
      {accent ? (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[2px] bg-signal"
        />
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/45 uppercase">
          {label}
        </p>
        <Icon
          aria-hidden="true"
          className="size-4 shrink-0 text-graphite/20"
          strokeWidth={1.8}
        />
      </div>
      <p className="mt-3 text-[26px] leading-none font-semibold tracking-[-0.03em] text-graphite">
        {value}
      </p>
      <p className="mt-2 text-[11px] leading-relaxed text-graphite/45">
        {note}
      </p>
    </div>
  )
}

function Panel({
  eyebrow,
  title,
  aside,
  children,
}: {
  eyebrow: string
  title: string
  aside?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="min-w-0 rounded-[10px] border border-steel bg-timetable p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/45 uppercase">
            {eyebrow}
          </p>
          <h2 className="mt-1.5 text-[19px] leading-tight font-semibold tracking-[-0.02em] text-graphite">
            {title}
          </h2>
        </div>
        {aside ? (
          <p className="text-[11px] leading-relaxed text-graphite/50">{aside}</p>
        ) : null}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  )
}

function TrendSummary({ points }: { points: SalesPoint[] }) {
  const total = points.reduce((sum, point) => sum + point.revenueBdt, 0)

  const peak = points.reduce<SalesPoint | null>(
    (best, point) => (!best || point.revenueBdt > best.revenueBdt ? point : best),
    null
  )

  if (!peak || peak.revenueBdt <= 0) {
    return <span>No paid revenue in this range</span>
  }

  return (
    <span>
      {formatBdt(total)} · peak {formatDay(peak.date)}
    </span>
  )
}

function SalesTrendChart({ points }: { points: SalesPoint[] }) {
  const maxRevenue = points.reduce(
    (max, point) => Math.max(max, point.revenueBdt),
    0
  )

  const total = points.reduce((sum, point) => sum + point.revenueBdt, 0)
  const totalBookings = points.reduce((sum, point) => sum + point.bookings, 0)

  if (points.length === 0) {
    return <EmptyNote>No revenue history yet.</EmptyNote>
  }

  const first = points[0]
  const last = points[points.length - 1]
  const middle = points[Math.floor(points.length / 2)]

  return (
    <div>
      <div
        role="img"
        aria-label={`Paid revenue for the last ${points.length} days: ${formatBdt(
          total
        )} from ${formatCount(totalBookings, "booking")}.`}
        className="relative"
      >
        <div aria-hidden="true" className="absolute inset-0">
          {[25, 50, 75].map((position) => (
            <span
              key={position}
              className="absolute inset-x-0 border-t border-dashed border-steel-soft"
              style={{ bottom: `${position}%` }}
            />
          ))}
        </div>

        <div className="relative flex h-36 items-end gap-1 overflow-hidden">
          {points.map((point) => {
            const height =
              maxRevenue > 0 ? (point.revenueBdt / maxRevenue) * 100 : 0
            const hasValue = point.revenueBdt > 0

            return (
              <div
                key={point.date}
                title={`${formatDay(point.date)} · ${formatBdt(
                  point.revenueBdt
                )} · ${formatCount(point.bookings, "booking")}`}
                className="group flex h-full min-w-0 flex-1 items-end"
              >
                <span
                  className={cn(
                    "w-full rounded-t-[2px] transition-colors",
                    hasValue
                      ? "bg-rail group-hover:bg-signal"
                      : "bg-steel-soft"
                  )}
                  style={{
                    height: hasValue ? `${Math.max(height, 3)}%` : "2px",
                  }}
                />
              </div>
            )
          })}
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between font-mono text-[9px] tracking-[0.08em] text-graphite/40 uppercase">
        <span>{formatDay(first.date)}</span>
        <span>{formatDay(middle.date)}</span>
        <span>{formatDay(last.date)}</span>
      </div>
    </div>
  )
}

function StatusMix({
  slices,
  totalBookings,
  unpaidValue,
}: {
  slices: StatusSlice[]
  totalBookings: number
  unpaidValue: number
}) {
  if (totalBookings === 0) {
    return <EmptyNote>No bookings recorded yet.</EmptyNote>
  }

  return (
    <div>
      <div
        className="flex h-2.5 overflow-hidden rounded-full bg-steel-soft"
        aria-hidden="true"
      >
        {slices
          .filter((slice) => slice.bookings > 0)
          .map((slice) => (
            <span
              key={slice.status}
              className={STATUS_META[slice.status].bar}
              style={{ width: `${(slice.bookings / totalBookings) * 100}%` }}
            />
          ))}
      </div>

      <ul className="mt-4 space-y-2.5">
        {slices.map((slice) => {
          const percent =
            totalBookings > 0
              ? Math.round((slice.bookings / totalBookings) * 100)
              : 0
          const meta = STATUS_META[slice.status]

          return (
            <li
              key={slice.status}
              className="flex items-center justify-between gap-3"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className={cn("size-2 shrink-0 rounded-full", meta.dot)}
                />
                <span className="truncate text-[12px] font-medium text-graphite/75">
                  {meta.label}
                </span>
              </span>
              <span className="flex shrink-0 items-baseline gap-2 font-mono text-[10px] text-graphite/45">
                <span className="text-[12px] font-semibold text-graphite">
                  {BDT_FORMATTER.format(slice.bookings)}
                </span>
                <span>{percent}%</span>
                <span className="text-graphite/35">
                  {BDT_FORMATTER.format(slice.seats)} seats
                </span>
              </span>
            </li>
          )
        })}
      </ul>

      <p className="mt-4 border-t border-steel-soft pt-3 text-[11px] leading-relaxed text-graphite/50">
        Unpaid value at risk:{" "}
        <span className="font-semibold text-graphite/70">
          {formatBdt(unpaidValue)}
        </span>
      </p>
    </div>
  )
}

function TopTrains({ trains }: { trains: TopTrain[] }) {
  if (trains.length === 0) {
    return <EmptyNote>No paid bookings to rank yet.</EmptyNote>
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Top trains by paid revenue</caption>
        <thead>
          <tr className="border-b border-steel">
            <th
              scope="col"
              className="pb-2.5 font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/45 uppercase"
            >
              Train
            </th>
            <th
              scope="col"
              className="pb-2.5 text-right font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/45 uppercase"
            >
              Seats
            </th>
            <th
              scope="col"
              className="pb-2.5 text-right font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/45 uppercase"
            >
              Revenue
            </th>
          </tr>
        </thead>
        <tbody>
          {trains.map((train, index) => (
            <tr
              key={train.trainId}
              className="border-b border-steel-soft last:border-b-0"
            >
              <td className="py-3 pr-3">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[10px] text-graphite/35">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-graphite">
                      {train.trainName || "Unknown train"}
                    </p>
                    <p className="font-mono text-[10px] text-graphite/45">
                      {train.trainCode || "—"}
                    </p>
                  </div>
                </div>
              </td>
              <td className="py-3 text-right font-mono text-[11px] text-graphite/60">
                {BDT_FORMATTER.format(train.seats)}
              </td>
              <td className="py-3 text-right font-mono text-[11px] font-semibold text-graphite">
                {formatBdt(train.revenueBdt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function UpcomingDemand({
  days,
  departures,
}: {
  days: UpcomingDay[]
  departures: UpcomingDeparture[]
}) {
  const maxSeats = days.reduce((max, day) => Math.max(max, day.seats), 0)
  const visibleDepartures = departures.slice(0, 4)

  return (
    <div>
      <div className="flex items-end gap-1.5" aria-hidden="true">
        {days.map((day) => {
          const height = maxSeats > 0 ? (day.seats / maxSeats) * 100 : 0

          return (
            <div
              key={day.travelDate}
              className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
              title={`${formatDay(day.travelDate)} · ${formatCount(
                day.seats,
                "seat"
              )} · ${formatCount(day.bookings, "booking")}`}
            >
              <div className="flex h-20 w-full items-end rounded-[3px] bg-concourse/70">
                <span
                  className={cn(
                    "w-full rounded-[3px]",
                    day.seats > 0 ? "bg-signal" : "bg-steel-soft"
                  )}
                  style={{
                    height: day.seats > 0 ? `${Math.max(height, 6)}%` : "3px",
                  }}
                />
              </div>
              <span className="font-mono text-[9px] text-graphite/40">
                {formatWeekday(day.travelDate)}
              </span>
            </div>
          )
        })}
      </div>

      <ul className="mt-4 space-y-2 border-t border-steel-soft pt-3">
        {visibleDepartures.length === 0 ? (
          <li>
            <EmptyNote>No bookings for the next departures yet.</EmptyNote>
          </li>
        ) : (
          visibleDepartures.map((departure) => (
            <li
              key={`${departure.travelDate}-${departure.trainId}`}
              className="flex items-center justify-between gap-3"
            >
              <span className="min-w-0">
                <span className="block truncate text-[12px] font-medium text-graphite/80">
                  {departure.trainName || "Unknown train"}
                </span>
                <span className="font-mono text-[9.5px] tracking-[0.06em] text-graphite/40 uppercase">
                  {departure.trainCode || "—"} · {formatDay(departure.travelDate)}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[10px] text-graphite/50">
                {formatCount(departure.seats, "seat")}
              </span>
            </li>
          ))
        )}
      </ul>
    </div>
  )
}

function SnapshotItem({
  label,
  value,
  tone = "default",
}: {
  label: string
  value: number
  tone?: "default" | "danger"
}) {
  return (
    <div className="min-w-[110px] flex-1 basis-[120px] bg-timetable px-4 py-3.5">
      <dt className="font-mono text-[9px] font-medium tracking-[0.1em] text-graphite/45 uppercase">
        {label}
      </dt>
      <dd
        className={cn(
          "mt-1 text-[18px] leading-none font-semibold tracking-[-0.02em]",
          tone === "danger" ? "text-red-700" : "text-graphite"
        )}
      >
        {BDT_FORMATTER.format(value)}
      </dd>
    </div>
  )
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-[6px] border border-dashed border-steel bg-concourse/40 px-3.5 py-3 text-[12px] leading-relaxed text-graphite/50">
      {children}
    </p>
  )
}

function OverviewSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((tile) => (
          <div
            key={tile}
            className="rounded-[10px] border border-steel bg-timetable p-5"
          >
            <div className="h-2.5 w-24 animate-pulse rounded bg-steel-soft" />
            <div className="mt-4 h-6 w-32 animate-pulse rounded bg-steel-soft" />
            <div className="mt-3 h-2.5 w-36 animate-pulse rounded bg-steel-soft" />
          </div>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="h-56 animate-pulse rounded-[10px] border border-steel bg-timetable" />
        <div className="h-56 animate-pulse rounded-[10px] border border-steel bg-timetable" />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="h-48 animate-pulse rounded-[10px] border border-steel bg-timetable" />
        <div className="h-48 animate-pulse rounded-[10px] border border-steel bg-timetable" />
      </div>
    </div>
  )
}


