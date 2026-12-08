"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  CircleAlert,
  Clock,
  CreditCard,
  Loader2,
  RefreshCw,
  Search,
  Ticket,
  Trash2,
  UserRound,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  BOOKING_STATUS_LABELS,
  formatBookingTimestamp,
  formatFareBdt,
  type BookingRecord,
  type BookingStatus,
} from "@/lib/bookings"
import { formatScheduleDuration, isOvernightSchedule } from "@/lib/trains"
import { cn } from "@/lib/utils"

type BookingsListResponse = {
  data?: BookingRecord[]
  error?: { message?: string }
}

type DeleteBookingResponse = {
  data?: { id: string }
  error?: { message?: string }
}

const STATUS_TABS: readonly { label: string; value: "ALL" | BookingStatus }[] =
  [
    { label: "All", value: "ALL" },
    { label: "Unpaid", value: "UNPAID" },
    { label: "Paid", value: "PAID" },
    { label: "Failed", value: "FAILED" },
    { label: "Cancelled", value: "CANCELLED" },
  ]

export function BookingsView({ createdId = "" }: { createdId?: string }) {
  const [bookings, setBookings] = useState<BookingRecord[]>([])
  const [statusFilter, setStatusFilter] = useState<"ALL" | BookingStatus>("ALL")
  const [loading, setLoading] = useState(true)
  const [reloadToken, setReloadToken] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(
    createdId
      ? "Your booking was saved as unpaid. Complete payment below or delete it if you change your mind."
      : null
  )
  const [deleteTarget, setDeleteTarget] = useState<BookingRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function loadBookings() {
      try {
        const response = await fetch("/api/v1/bookings?page=1&limit=50", {
          cache: "no-store",
          signal: controller.signal,
        })
        const body = (await response
          .json()
          .catch(() => null)) as BookingsListResponse | null

        if (controller.signal.aborted) {
          return
        }

        if (!response.ok) {
          setError(
            response.status === 401
              ? "Your session expired. Sign in again to view your bookings."
              : (body?.error?.message ?? "Could not load your bookings.")
          )
          return
        }

        setBookings(body?.data ?? [])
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

    void loadBookings()

    return () => controller.abort()
  }, [reloadToken])

  function handleRefresh() {
    setLoading(true)
    setError(null)
    setNotice(null)
    setReloadToken((token) => token + 1)
  }

  async function handleConfirmDelete(booking: BookingRecord) {
    setDeleting(true)
    setError(null)
    setNotice(null)

    try {
      const response = await fetch(`/api/v1/bookings/${booking.id}`, {
        method: "DELETE",
      })
      const body = (await response
        .json()
        .catch(() => null)) as DeleteBookingResponse | null

      if (!response.ok) {
        setError(body?.error?.message ?? "Could not delete this booking.")
        return
      }

      setDeleteTarget(null)
      setBookings((current) => current.filter((item) => item.id !== booking.id))
      setNotice(
        `Deleted booking for ${booking.train.trainName} (#${booking.train.trainCode}) on ${booking.travelDate}.`
      )
    } catch {
      setError("Could not reach the server. Try again.")
    } finally {
      setDeleting(false)
    }
  }

  const visibleBookings = useMemo(() => {
    if (statusFilter === "ALL") {
      return bookings
    }

    return bookings.filter((booking) => booking.status === statusFilter)
  }, [bookings, statusFilter])

  const unpaidCount = useMemo(
    () => bookings.filter((booking) => booking.status === "UNPAID").length,
    [bookings]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-steel pb-5">
        <div>
          <p className="font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
            Account / My bookings
          </p>
          <h1 className="mt-1.5 text-[28px] leading-tight font-semibold tracking-[-0.03em] text-graphite">
            My bookings
          </h1>
          <p className="mt-1 text-[14px] text-graphite/60">
            Review saved bookings, complete payment via SSLCommerz Sandbox, or
            remove unpaid bookings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="rail-outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading}
            className="h-9 gap-1.5 rounded-[4px] px-3 text-[13px]"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn("size-3.5", loading && "animate-spin")}
            />
            Refresh
          </Button>
          <Link
            href="/search"
            className="inline-flex h-9 items-center gap-1.5 rounded-[4px] bg-rail px-4 text-[13px] font-semibold text-white transition-colors hover:bg-rail-deep focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none"
          >
            <Search aria-hidden="true" className="size-3.5" />
            Search trains
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter bookings by status"
          className="flex flex-wrap items-center gap-1.5"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value
            const count =
              tab.value === "ALL"
                ? bookings.length
                : bookings.filter((b) => b.status === tab.value).length

            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.value)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-[4px] border px-3 text-[12px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none",
                  active
                    ? "border-rail bg-rail text-white"
                    : "border-steel bg-timetable text-graphite/75 hover:border-rail/50 hover:text-graphite"
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    "font-mono text-[10px] tabular-nums",
                    active ? "text-white/80" : "text-graphite/45"
                  )}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {unpaidCount > 0 ? (
          <p className="font-mono text-[11px] text-graphite/60">
            {unpaidCount} unpaid{" "}
            {unpaidCount === 1 ? "booking" : "bookings"} awaiting payment
          </p>
        ) : null}
      </div>

      {error ? (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertTitle className="text-[13px] font-semibold">
            Action failed
          </AlertTitle>
          <AlertDescription className="text-[12px] leading-relaxed">
            {error}
          </AlertDescription>
        </Alert>
      ) : null}

      {notice ? (
        <Alert className="border-signal/30 bg-signal-soft text-graphite">
          <CheckCircle2 className="text-signal" aria-hidden="true" />
          <AlertTitle className="text-[13px] font-semibold text-graphite">
            Bookings updated
          </AlertTitle>
          <AlertDescription className="text-[12px] leading-relaxed text-graphite/75">
            {notice}
          </AlertDescription>
        </Alert>
      ) : null}

      {loading && bookings.length === 0 ? (
        <div
          role="status"
          className="flex items-center gap-3 rounded-[10px] border border-steel bg-timetable px-5 py-6 text-[14px] text-graphite/75"
        >
          <Loader2
            aria-hidden="true"
            className="size-4 animate-spin text-signal"
          />
          Loading your bookings…
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-steel bg-timetable p-10 text-center">
          <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-concourse text-graphite/45">
            <Ticket aria-hidden="true" className="size-5" strokeWidth={1.8} />
          </span>
          <p className="mt-4 text-[15px] font-semibold text-graphite">
            {bookings.length === 0
              ? "You have no bookings yet"
              : `No ${BOOKING_STATUS_LABELS[statusFilter as BookingStatus]?.toLowerCase() ?? ""} bookings`}
          </p>
          <p className="mx-auto mt-1.5 max-w-[46ch] text-[13px] leading-relaxed text-graphite/60">
            {bookings.length === 0
              ? "Search intercity trains, choose your seats, and click Save & continue to see your bookings here."
              : "Switch tabs above to view bookings in other states."}
          </p>
          {bookings.length === 0 ? (
            <Link
              href="/search"
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-[4px] bg-signal px-5 text-[13px] font-semibold text-white transition-colors hover:bg-signal-deep"
            >
              Search trains
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          {visibleBookings.map((booking) => {
            const isJustCreated = createdId === booking.id
            const isUnpaid = booking.status === "UNPAID"
            const isPaid = booking.status === "PAID"
            const overnight = isOvernightSchedule(
              booking.train.departureTime,
              booking.train.arrivalTime
            )
            const duration = formatScheduleDuration(
              booking.train.departureTime,
              booking.train.arrivalTime
            )

            return (
              <article
                key={booking.id}
                className={cn(
                  "overflow-hidden rounded-[10px] border bg-timetable transition-colors",
                  isJustCreated
                    ? "border-signal ring-2 ring-signal/20"
                    : "border-steel"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-steel-soft bg-concourse/50 px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-graphite">
                      {booking.train.trainName}
                    </h2>
                    <Badge
                      variant="outline"
                      className="border-steel bg-timetable font-mono text-[10px] tracking-[0.06em] text-graphite/75"
                    >
                      #{booking.train.trainCode}
                    </Badge>
                    <BookingStatusBadge status={booking.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-graphite/55">
                    <span className="inline-flex items-center gap-1">
                      <Calendar aria-hidden="true" className="size-3.5" />
                      {booking.travelDate} (BST)
                    </span>
                    <span>Saved {formatBookingTimestamp(booking.createdAt)}</span>
                  </div>
                </div>

                <div className="grid gap-5 px-5 py-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                  <div className="space-y-4">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-6">
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] tracking-[0.1em] text-graphite/50 uppercase">
                          Departure (BST)
                        </p>
                        <p className="mt-1 font-mono text-[20px] leading-none font-semibold text-graphite tabular-nums">
                          {booking.train.departureTime || "—"}
                        </p>
                        <p className="mt-1 truncate text-[14px] font-medium text-graphite/85">
                          {booking.train.origin || "—"}
                        </p>
                      </div>

                      <div className="flex min-w-[100px] flex-col items-center text-center sm:min-w-[150px]">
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
                          <span className="mt-1 font-mono text-[9px] font-medium tracking-[0.06em] text-signal-deep uppercase">
                            Overnight · +1d
                          </span>
                        ) : null}
                      </div>

                      <div className="min-w-0 text-right">
                        <p className="font-mono text-[10px] tracking-[0.1em] text-graphite/50 uppercase">
                          Arrival (BST)
                        </p>
                        <p className="mt-1 font-mono text-[20px] leading-none font-semibold text-graphite tabular-nums">
                          {booking.train.arrivalTime || "—"}
                          {overnight ? (
                            <span className="ml-1 align-top font-mono text-[10px] font-medium text-signal-deep">
                              +1d
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-1 truncate text-[14px] font-medium text-graphite/85">
                          {booking.train.destination || "—"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-steel-soft pt-3.5">
                      <span className="font-mono text-[10px] tracking-[0.1em] text-graphite/50 uppercase">
                        Passengers ({booking.seatCount}):
                      </span>
                      {booking.passengers.map((passenger) => (
                        <Badge
                          key={`${booking.id}-${passenger.seatNumber}`}
                          variant="outline"
                          className="gap-1.5 border-steel bg-concourse/60 px-2.5 py-1 text-[12px] font-medium text-graphite"
                        >
                          <UserRound
                            aria-hidden="true"
                            className="size-3 text-signal"
                          />
                          {passenger.name}
                          <span className="font-mono text-[10px] text-signal-deep">
                            Seat {passenger.seatNumber}
                          </span>
                        </Badge>
                      ))}
                    </div>

                    <p className="font-mono text-[12px] text-graphite/65 tabular-nums">
                      Total price:{" "}
                      <span className="font-semibold text-graphite">
                        {formatFareBdt(booking.pricing.totalFareBdt)}
                      </span>
                      {booking.pricing.unitFareBdt ? (
                        <span className="ml-2 text-graphite/50">
                          ({formatFareBdt(booking.pricing.unitFareBdt)} ×{" "}
                          {booking.seatCount})
                        </span>
                      ) : null}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 border-t border-steel-soft pt-4 lg:flex-col lg:items-stretch lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                    {isUnpaid ? (
                      <Link
                        href={`/payment/${booking.id}`}
                        className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-[4px] bg-signal px-5 text-[13px] font-semibold text-white transition-colors hover:bg-signal-deep focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable focus-visible:outline-none lg:flex-none"
                      >
                        <CreditCard aria-hidden="true" className="size-4" />
                        Pay now
                      </Link>
                    ) : null}

                    {!isPaid ? (
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={deleting}
                        onClick={() => setDeleteTarget(booking)}
                        className="h-10 flex-1 gap-1.5 rounded-[4px] px-4 text-[13px] font-semibold lg:flex-none"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                        Delete
                      </Button>
                    ) : (
                      <Badge
                        variant="outline"
                        className="justify-center border-signal/35 bg-signal-soft px-3 py-2 font-mono text-[10px] tracking-[0.08em] text-signal-deep uppercase"
                      >
                        Final sale · Paid
                      </Badge>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setDeleteTarget(null)
          }
        }}
      >
        <AlertDialogContent className="border-steel bg-timetable text-graphite">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[17px] font-semibold text-graphite">
              Delete this booking?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[13px] leading-relaxed text-graphite/65">
              This will permanently remove your{" "}
              {deleteTarget
                ? `${deleteTarget.train.trainName} (#${deleteTarget.train.trainCode})`
                : ""}{" "}
              booking for {deleteTarget?.travelDate} (
              {deleteTarget?.seatCount}{" "}
              {deleteTarget?.seatCount === 1 ? "seat" : "seats"}). Paid bookings
              cannot be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={deleting}
              className="h-9 rounded-[4px] px-3 text-[12px]"
            >
              Keep booking
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={() => {
                if (deleteTarget) {
                  void handleConfirmDelete(deleteTarget)
                }
              }}
              className="h-9 gap-1.5 rounded-[4px] px-3 text-[12px]"
            >
              {deleting ? (
                <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
              ) : (
                <Trash2 aria-hidden="true" className="size-3.5" />
              )}
              {deleting ? "Deleting…" : "Delete booking"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-mono text-[9px] font-medium tracking-[0.1em] uppercase",
        status === "PAID" &&
          "border-signal/35 bg-signal-soft text-signal-deep",
        status === "UNPAID" &&
          "border-amber-500/35 bg-amber-50 text-amber-800",
        status === "FAILED" &&
          "border-destructive/35 bg-destructive/10 text-destructive",
        status === "CANCELLED" &&
          "border-steel bg-concourse text-graphite/60"
      )}
    >
      {BOOKING_STATUS_LABELS[status]}
    </Badge>
  )
}
