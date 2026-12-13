"use client"

import { usePathname } from "next/navigation"

import { Badge } from "@/components/ui/badge"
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
  type BookingPagination,
  type BookingRecord,
  type BookingStatus,
} from "@/lib/bookings"
import { cn } from "@/lib/utils"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"

const headClass =
  "px-4 py-3 font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/50 uppercase"

/**
 * Renders one page of the booking ledger with page links derived from the
 * server `pagination` metadata.
 */
export function BookingList({
  bookings,
  pagination,
}: {
  bookings: BookingRecord[]
  pagination: BookingPagination | null
}) {
  const pathname = usePathname()
  const currentPage = pagination?.page ?? 1
  const pageCount = pagination?.totalPages ?? 0
  const hasPrevPage = pagination?.hasPrevPage ?? currentPage > 1
  const hasNextPage = pagination?.hasNextPage ?? currentPage < pageCount
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1)

  function pageHref(page: number) {
    return `${pathname}?page=${page}`
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-[8px] border border-steel-soft">
        <Table>
          <TableHeader>
            <TableRow className="border-steel bg-concourse/60 hover:bg-concourse/60">
              <TableHead className={cn(headClass, "pl-4")}>Booking</TableHead>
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
        {pageCount > 0 ? (
          <Pagination className="px-4 py-3 text-graphite">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href={pageHref(Math.max(currentPage - 1, 1))}
                  aria-disabled={!hasPrevPage}
                  className={cn(
                    !hasPrevPage && "pointer-events-none opacity-50"
                  )}
                />
              </PaginationItem>

              {pages.map((page) => (
                <PaginationItem key={page}>
                  <PaginationLink
                    href={pageHref(page)}
                    isActive={page === currentPage}
                  >
                    {page}
                  </PaginationLink>
                </PaginationItem>
              ))}

              <PaginationItem>
                <PaginationNext
                  href={pageHref(Math.min(currentPage + 1, pageCount))}
                  aria-disabled={!hasNextPage}
                  className={cn(
                    !hasNextPage && "pointer-events-none opacity-50"
                  )}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        ) : null}
      </div>

      {pagination ? (
        <p className="font-mono text-[10px] font-medium tracking-[0.1em] text-graphite/45 uppercase">
          Page {pagination.page} of {Math.max(pagination.totalPages, 1)} ·{" "}
          {pagination.totalItems}{" "}
          {pagination.totalItems === 1 ? "booking" : "bookings"} ·{" "}
          {pagination.pageSize} per page
        </p>
      ) : null}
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
