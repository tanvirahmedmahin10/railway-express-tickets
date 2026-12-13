"use client"

import { useEffect, useMemo, useState } from "react"
import { CircleAlert, Loader2, RefreshCw, Ticket } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  BOOKING_STATUS_LABELS,
  formatBookingTimestamp,
  formatFareBdt,
  type BookingRecord,
  type BookingStatus,
} from "@/lib/bookings"
import { cn } from "@/lib/utils"

type AllBookingsResponse = {
  data?: BookingRecord[]
  error?: { message?: string }
}

const headClass =
  "px-4 py-3 font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/50 uppercase"

const STATUS_ORDER: BookingStatus[] = ["PAID", "UNPAID", "FAILED", "CANCELLED"]

/**
 * Staff ledger for operators and admins: loads every booking in one request
 * (`GET /api/v1/bookings/all`) and renders it as a single table. There is no
 * pagination by design.
 */
export function AllBookingsView() {
  const [bookings, setBookings] = useState<BookingRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadBookings() {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch("/api/v1/bookings/all", {
          cache: "no-store",
          signal: controller.signal,
        })
        const body = (await response
          .json()
          .catch(() => null)) as AllBookingsResponse | null

        if (controller.signal.aborted) {
          return
        }

        if (!response.ok) {
          setBookings([])
          setError(
            response.status === 401
              ? "Sign in again to load the booking ledger."
              : response.status === 403
                ? "Only operators and admins can view the booking ledger."
                : (body?.error?.message ?? "Could not load bookings.")
          )
          return
        }

        setBookings(body?.data ?? [])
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

    void loadBookings()

    return () => controller.abort()
  }, [reloadToken])

  const summary = useMemo(() => {
    const byStatus = STATUS_ORDER.reduce<Record<BookingStatus, number>>(
      (counts, status) => ({ ...counts, [status]: 0 }),
      { PAID: 0, UNPAID: 0, FAILED: 0, CANCELLED: 0 }
    )

    let seats = 0
    let revenue = 0

    for (const booking of bookings) {
      byStatus[booking.status] += 1
      seats += booking.seatCount
      if (booking.status === "PAID") {
        revenue += booking.pricing.totalFareBdt ?? 0
      }
    }

    return { byStatus, seats, revenue }
  }, [bookings])

  function refresh() {
    setError(null)
    setReloadToken((token) => token + 1)
  }

  return (
    <Card className="gap-0 rounded-[10px] bg-timetable py-0 ring-steel">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-steel-soft px-6 py-5">
        <div>
          <CardTitle className="text-[19px] font-semibold tracking-[-0.02em] text-graphite">
            Booking ledger
          </CardTitle>
          <CardDescription className="mt-1 text-[13px] leading-relaxed text-graphite/60">
            Every booking in the system, newest first.
          </CardDescription>
        </div>

        <div className="flex items-center gap-2.5">
          <p className="font-mono text-[10px] font-medium tracking-[0.1em] text-graphite/45 uppercase">
            {loading
              ? "Loading"
              : `${bookings.length} ${bookings.length === 1 ? "booking" : "bookings"}`}
          </p>
          <Button
            type="button"
            variant="rail-outline"
            size="icon"
            onClick={refresh}
            disabled={loading}
            aria-label="Refresh bookings"
            className="size-9 rounded-[4px]"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn("size-4", loading && "animate-spin")}
            />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 px-6 py-5">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryTile label="Bookings" value={bookings.length} />
          <SummaryTile label="Seats booked" value={summary.seats} />
          <SummaryTile label="Paid" value={summary.byStatus.PAID} />
          <SummaryTile
            label="Paid revenue"
            value={formatFareBdt(summary.revenue)}
          />
        </div>

        {error ? (
          <Alert variant="destructive">
            <CircleAlert aria-hidden="true" />
            <AlertTitle className="text-[13px] font-semibold">
              Bookings unavailable
            </AlertTitle>
            <AlertDescription className="text-[12px] leading-relaxed">
              {error}
            </AlertDescription>
          </Alert>
        ) : null}

        {loading && bookings.length === 0 ? (
          <div className="flex items-center gap-3 rounded-[8px] border border-steel-soft px-4 py-6 text-[13px] text-graphite/70">
            <Loader2
              aria-hidden="true"
              className="size-4 animate-spin text-signal"
            />
            Loading bookings…
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-[8px] border border-dashed border-steel bg-concourse/40 p-10 text-center">
            <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-timetable text-graphite/45">
              <Ticket aria-hidden="true" className="size-5" strokeWidth={1.8} />
            </span>
            <p className="mt-4 text-[14px] font-semibold text-graphite">
              No bookings yet
            </p>
            <p className="mx-auto mt-1.5 max-w-[46ch] text-[12px] leading-relaxed text-graphite/55">
              Bookings created by passengers will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[8px] border border-steel-soft">
            <Table>
              <TableHeader>
                <TableRow className="border-steel bg-concourse/60 hover:bg-concourse/60">
                  <TableHead className={cn(headClass, "pl-4")}>
                    Booking
                  </TableHead>
                  <TableHead className={headClass}>Passenger</TableHead>
                  <TableHead className={headClass}>Train</TableHead>
                  <TableHead className={headClass}>Travel date</TableHead>
                  <TableHead className={headClass}>Seats</TableHead>
                  <TableHead className={headClass}>Total</TableHead>
                  <TableHead className={headClass}>Status</TableHead>
                  <TableHead className={headClass}>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bookings.map((booking) => (
                  <TableRow
                    key={booking.id}
                    className="border-steel-soft hover:bg-concourse/40"
                  >
                    <TableCell className="px-4 py-3.5">
                      <p className="font-mono text-[12px] font-medium text-graphite">
                        #{booking.id.slice(-8).toUpperCase()}
                      </p>
                      <p className="mt-0.5 text-[11px] text-graphite/50">
                        {booking.channel}
                      </p>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 whitespace-normal">
                      <p className="text-[13px] font-medium text-graphite">
                        {booking.customer.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-graphite/50">
                        {booking.customer.email}
                      </p>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 whitespace-normal">
                      <p className="text-[13px] font-medium text-graphite">
                        {booking.train.trainName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-graphite/50">
                        {booking.train.trainCode} · {booking.train.origin} →{" "}
                        {booking.train.destination}
                      </p>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 font-mono text-[12px] text-graphite/75">
                      {booking.travelDate}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 whitespace-normal">
                      <p className="text-[12px] text-graphite/75">
                        {booking.seatCount}{" "}
                        {booking.seatCount === 1 ? "seat" : "seats"}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-graphite/50">
                        {booking.seatNumbers.join(", ")}
                      </p>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 font-mono text-[12px] font-medium text-graphite">
                      {formatFareBdt(booking.pricing.totalFareBdt)}
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <StatusBadge status={booking.status} />
                    </TableCell>
                    <TableCell className="px-4 py-3.5 font-mono text-[11px] text-graphite/50">
                      {formatBookingTimestamp(booking.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function SummaryTile({
  label,
  value,
}: {
  label: string
  value: number | string
}) {
  return (
    <div className="rounded-[8px] border border-steel-soft bg-concourse/40 px-4 py-3">
      <p className="font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/45 uppercase">
        {label}
      </p>
      <p className="mt-1.5 font-mono text-[17px] font-semibold text-graphite">
        {value}
      </p>
    </div>
  )
}

function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-mono text-[9px] font-medium tracking-[0.1em] uppercase",
        status === "PAID" && "border-signal/35 bg-signal-soft text-signal-deep",
        status === "UNPAID" && "border-amber-500/35 bg-amber-50 text-amber-800",
        status === "FAILED" &&
          "border-destructive/35 bg-destructive/10 text-destructive",
        status === "CANCELLED" && "border-steel bg-concourse text-graphite/60"
      )}
    >
      {BOOKING_STATUS_LABELS[status]}
    </Badge>
  )
}
