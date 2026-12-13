"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { CircleAlert, Loader2, RefreshCw, Ticket } from "lucide-react"

import { BookingList } from "@/components/bookings/booking-list"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { type BookingPagination, type BookingRecord } from "@/lib/bookings"
import { cn } from "@/lib/utils"

type AllBookingsResponse = {
  data?: BookingRecord[]
  pagination?: BookingPagination
  error?: { message?: string }
}

const INITIAL_PAGE = 1
const PAGE_SIZE = 20

/**
 * Staff ledger loader for operators and admins.
 *
 * Reads `?page=` from the URL, requests that page
 * (`GET /api/v1/bookings/all?page=&pageSize=`) and hands the bookings plus
 * server pagination metadata to `BookingList`.
 */
export function AllBookingsView() {
  const searchParams = useSearchParams()
  const requestedPage = Number.parseInt(searchParams.get("page") ?? "", 10)
  const page =
    Number.isFinite(requestedPage) && requestedPage > 0
      ? requestedPage
      : INITIAL_PAGE

  const [bookings, setBookings] = useState<BookingRecord[]>([])
  const [pagination, setPagination] = useState<BookingPagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadBookings() {
      setLoading(true)
      setError(null)

      try {
        const params = new URLSearchParams({
          page: String(page),
          pageSize: String(PAGE_SIZE),
        })
        const response = await fetch(`/api/v1/bookings/all?${params}`, {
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
          setPagination(null)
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
        setPagination(body?.pagination ?? null)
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
  }, [page, reloadToken])

  function refresh() {
    setError(null)
    setReloadToken((token) => token + 1)
  }

  const totalItems = pagination?.totalItems ?? bookings.length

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
              : `${totalItems} ${totalItems === 1 ? "booking" : "bookings"}`}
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

      <CardContent className="px-6 py-5">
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
          <BookingList bookings={bookings} pagination={pagination} />
        )}
      </CardContent>
    </Card>
  )
}
