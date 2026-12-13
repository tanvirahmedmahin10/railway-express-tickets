import Link from "next/link"
import { Calendar, Clock, CreditCard, Trash2, UserRound } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  BOOKING_STATUS_LABELS,
  formatBookingTimestamp,
  formatFareBdt,
  type BookingPagination,
  type BookingRecord,
  type BookingStatus,
} from "@/lib/bookings"
import { formatScheduleDuration, isOvernightSchedule } from "@/lib/trains"
import { cn } from "@/lib/utils"

/**
 * Renders the saved-booking cards.
 *
 * `pagination` is passed in by `BookingsView` and currently only drives a
 * read-only summary line; there are no page controls yet.
 */
export function BookingsList({
  bookings,
  pagination,
  createdId = "",
  deleting = false,
  onDelete,
}: {
  bookings: BookingRecord[]
  pagination: BookingPagination | null
  createdId?: string
  deleting?: boolean
  onDelete: (booking: BookingRecord) => void
}) {
  return (
    <div className="space-y-4">
      {bookings.map((booking) => {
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
                    onClick={() => onDelete(booking)}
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

      {pagination ? (
        <p className="pt-1 font-mono text-[10px] font-medium tracking-[0.1em] text-graphite/45 uppercase">
          Page {pagination.page} of {Math.max(pagination.totalPages, 1)} ·{" "}
          {pagination.totalItems}{" "}
          {pagination.totalItems === 1 ? "booking" : "bookings"} ·{" "}
          {pagination.pageSize} per page
        </p>
      ) : null}
    </div>
  )
}

function BookingStatusBadge({ status }: { status: BookingStatus }) {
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
