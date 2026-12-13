"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  Loader2,
  RefreshCw,
  Search,
  Ticket,
  Trash2,
} from "lucide-react"

import { BookingsList } from "@/components/bookings/bookings-list"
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
import { Button } from "@/components/ui/button"
import {
  BOOKING_STATUS_LABELS,
  type BookingPagination,
  type BookingRecord,
  type BookingStatus,
} from "@/lib/bookings"
import { cn } from "@/lib/utils"

type BookingsListResponse = {
  data?: BookingRecord[]
  pagination?: {
    page: number
    limit: number
    totalItems: number
    totalPages: number
    hasPrevPage?: boolean
    hasNextPage?: boolean
  }
  error?: { message?: string }
}

type DeleteBookingResponse = {
  data?: { id: string }
  error?: { message?: string }
}

type LoadBookingsResult = {
  bookings: BookingRecord[]
  pagination: BookingPagination | null
  error?: string
}

const INITIAL_PAGE = 1
const PAGE_SIZE = 50

/**
 * Fetches one page of the signed-in passenger's bookings.
 *
 * Returns the rows together with the server's pagination metadata so callers
 * can wire page controls later.
 */
async function loadBookings({
  page,
  pageSize,
  signal,
}: {
  page: number
  pageSize: number
  signal: AbortSignal
}): Promise<LoadBookingsResult> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(pageSize),
  })

  try {
    const response = await fetch(`/api/v1/bookings?${params}`, {
      cache: "no-store",
      signal,
    })
    const body = (await response
      .json()
      .catch(() => null)) as BookingsListResponse | null

    if (!response.ok) {
      return {
        bookings: [],
        pagination: null,
        error:
          response.status === 401
            ? "Your session expired. Sign in again to view your bookings."
            : (body?.error?.message ?? "Could not load your bookings."),
      }
    }

    const meta = body?.pagination

    return {
      bookings: body?.data ?? [],
      pagination: meta
        ? {
            page: meta.page,
            pageSize: meta.limit,
            totalItems: meta.totalItems,
            totalPages: meta.totalPages,
            hasPrevPage: meta.hasPrevPage ?? meta.page > 1,
            hasNextPage: meta.hasNextPage ?? meta.page < meta.totalPages,
          }
        : null,
    }
  } catch {
    return {
      bookings: [],
      pagination: null,
      error: "Could not reach the server. Check your connection and try again.",
    }
  }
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
  const [pagination, setPagination] = useState<BookingPagination | null>(null)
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

    async function run() {
      const result = await loadBookings({
        page: INITIAL_PAGE,
        pageSize: PAGE_SIZE,
        signal: controller.signal,
      })

      if (controller.signal.aborted) {
        return
      }

      setBookings(result.bookings)
      setPagination(result.pagination)
      setError(result.error ?? null)
      setLoading(false)
    }

    void run()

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
      setPagination((current) => {
        if (!current) {
          return current
        }

        const totalItems = Math.max(current.totalItems - 1, 0)
        const totalPages = Math.ceil(totalItems / current.pageSize)

        return {
          ...current,
          totalItems,
          totalPages,
          hasPrevPage: current.page > 1,
          hasNextPage: current.page < totalPages,
        }
      })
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
            {unpaidCount} unpaid {unpaidCount === 1 ? "booking" : "bookings"}{" "}
            awaiting payment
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
        <BookingsList
          bookings={visibleBookings}
          pagination={pagination}
          createdId={createdId}
          deleting={deleting}
          onDelete={setDeleteTarget}
        />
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
              booking for {deleteTarget?.travelDate} ({deleteTarget?.seatCount}{" "}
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
