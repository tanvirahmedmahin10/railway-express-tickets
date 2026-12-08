"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import {
  ArrowLeft,
  Calendar,
  CircleAlert,
  Clock,
  CreditCard,
  Info,
  Loader2,
  Lock,
  RotateCcw,
  ShieldAlert,
  Ticket,
  TrainFront,
  UserRound,
  Users,
} from "lucide-react"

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
import { Separator } from "@/components/ui/separator"
import { withNextParam } from "@/lib/auth-redirect"
import { formatScheduleDuration, isOvernightSchedule } from "@/lib/trains"
import { cn } from "@/lib/utils"

type BookingPassenger = {
  name: string
  seatNumber: number
}

type BookingReview = {
  id: string
  status: string
  channel: string
  customer: {
    name: string
    email: string
  }
  train: {
    trainId: string
    trainCode: string
    trainName: string
    origin: string
    destination: string
    departureTime: string
    arrivalTime: string
  }
  travelDate: string
  seatNumbers: number[]
  seatCount: number
  passengers: BookingPassenger[]
  pricing: {
    currency: string
    unitFareBdt?: number | null
    totalFareBdt: number | null
  }
  createdAt: string
  updatedAt: string
}

type BookingResponse = {
  data?: BookingReview
  error?: {
    code?: string
    message?: string
  }
}

type PaymentInitResponse = {
  success?: boolean
  url?: string
  failedreason?: string
}

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  UNPAID: {
    label: "Payment pending",
    className: "border-steel bg-concourse text-graphite/75",
  },
  PAID: {
    label: "Paid",
    className: "border-signal/40 bg-signal-soft text-signal-deep",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "border-steel bg-concourse text-graphite/55",
  },
  FAILED: {
    label: "Payment failed",
    className: "border-destructive/30 bg-destructive/10 text-destructive",
  },
}

const TRAVEL_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

const TIMESTAMP_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Dhaka",
})

const BDT_FORMATTER = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
})

const labelClass =
  "font-mono text-[10px] font-medium tracking-[0.12em] text-graphite/50 uppercase"

const cardClass = "gap-0 rounded-[10px] bg-timetable py-0 ring-steel"

function formatTravelDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value || "—"
  }

  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isNaN(date.getTime())
    ? value
    : TRAVEL_DATE_FORMATTER.format(date)
}

function formatTimestamp(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "—"
    : `${TIMESTAMP_FORMATTER.format(date)} BST`
}

function formatBdt(value: number) {
  return `${BDT_FORMATTER.format(value)} BDT`
}

/** `2+2` coach: columns 1 and 4 are window seats. */
function seatPosition(seatNumber: number) {
  const column = ((seatNumber - 1) % 4) + 1
  return column === 1 || column === 4 ? "Window" : "Aisle"
}

export function PaymentReview({ bookingId }: { bookingId: string }) {
  const [booking, setBooking] = useState<BookingReview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [errorCode, setErrorCode] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [isStartingPayment, setIsStartingPayment] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadBooking() {
      setLoading(true)
      setError(null)
      setErrorCode(null)

      try {
        const response = await fetch(
          `/api/v1/bookings/${encodeURIComponent(bookingId)}`,
          {
            credentials: "same-origin",
            cache: "no-store",
            signal: controller.signal,
          }
        )

        const body = (await response
          .json()
          .catch(() => null)) as BookingResponse | null

        if (!response.ok || !body?.data) {
          if (!controller.signal.aborted) {
            setErrorCode(body?.error?.code ?? null)
            setError(body?.error?.message ?? "Could not load this booking.")
          }
          return
        }

        if (!controller.signal.aborted) {
          setBooking(body.data)
        }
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

    void loadBooking()

    return () => controller.abort()
  }, [bookingId, reloadKey])

  async function handlePayNow() {
    if (isStartingPayment || !booking) {
      return
    }

    setPaymentError(null)
    setIsStartingPayment(true)

    try {
      // Demo SSLCommerz handoff: the scaffold init endpoint uses its own
      // hardcoded payload, so the booking is not attached to the session yet.
      const response = await fetch("/api/v1/payments/init", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bookingId: booking.id,
          trainId: booking.train.trainId,
          travelDate: booking.travelDate,
          seatNumbers: booking.seatNumbers,
          seatCount: booking.seatCount,
          passengers: booking.passengers,
          totalFareBdt: booking.pricing.totalFareBdt,
        }),
      })

      const body = (await response
        .json()
        .catch(() => null)) as PaymentInitResponse | null

      if (!response.ok || !body?.url) {
        setPaymentError(
          body?.failedreason ??
            "The payment gateway did not return a checkout link. Please try again."
        )
        return
      }

      window.location.assign(body.url)
    } catch {
      setPaymentError(
        "Could not reach the payment gateway. No money was charged."
      )
    } finally {
      setIsStartingPayment(false)
    }
  }

  if (loading) {
    return (
      <div role="status" className="space-y-5">
        <span className="sr-only">Loading booking details…</span>
        <div className="h-9 w-56 animate-pulse rounded-[4px] bg-steel-soft" />
        <div className="h-16 w-full animate-pulse rounded-[10px] border border-steel bg-timetable" />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_23rem]">
          <div className="space-y-5">
            <div className="h-64 animate-pulse rounded-[10px] border border-steel bg-timetable" />
            <div className="h-44 animate-pulse rounded-[10px] border border-steel bg-timetable" />
          </div>
          <div className="h-80 animate-pulse rounded-[10px] border border-steel bg-timetable" />
        </div>
      </div>
    )
  }

  if (error || !booking) {
    const notFound =
      errorCode === "NOT_FOUND" ||
      errorCode === "BAD_REQUEST" ||
      errorCode === "VALIDATION_ERROR"
    const unauthorized = errorCode === "UNAUTHORIZED"

    return (
      <div className="space-y-4">
        <Link
          href="/search"
          className="inline-flex items-center gap-2 rounded-[4px] text-[13px] font-medium text-rail transition-colors hover:text-rail-deep focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to train search
        </Link>

        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertTitle className="text-[13px] font-semibold">
            {notFound
              ? "Booking not found"
              : unauthorized
                ? "Session expired"
                : "Could not load the booking"}
          </AlertTitle>
          <AlertDescription className="text-[12px] leading-relaxed">
            {notFound ? (
              "No booking matches this reference on your account. Check the link or save a new booking."
            ) : unauthorized ? (
              <>
                Your session is no longer valid.{" "}
                <Link
                  href={withNextParam("/login", `/payment/${bookingId}`)}
                  className="font-semibold underline underline-offset-2"
                >
                  Sign in again
                </Link>{" "}
                to review this booking.
              </>
            ) : (
              (error ?? "Something went wrong while loading this booking.")
            )}
          </AlertDescription>
        </Alert>

        {unauthorized ? null : (
          <Button
            type="button"
            variant="rail-outline"
            onClick={() => setReloadKey((current) => current + 1)}
            className="h-10 gap-2 rounded-[4px] px-4 text-[13px] font-semibold"
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            Try again
          </Button>
        )}
      </div>
    )
  }

  const { train, pricing } = booking
  const overnight = isOvernightSchedule(train.departureTime, train.arrivalTime)
  const duration = formatScheduleDuration(
    train.departureTime,
    train.arrivalTime
  )
  const status = STATUS_STYLES[booking.status] ?? {
    label: booking.status,
    className: "border-steel bg-concourse text-graphite/70",
  }
  const totalFare = pricing.totalFareBdt
  const unitFare =
    typeof pricing.unitFareBdt === "number" && pricing.unitFareBdt >= 1
      ? pricing.unitFareBdt
      : totalFare !== null &&
          booking.seatCount > 0 &&
          totalFare % booking.seatCount === 0
        ? totalFare / booking.seatCount
        : null
  const isUnpaid = booking.status === "UNPAID"

  const backHref = booking.travelDate
    ? `/trains/${train.trainId}?date=${encodeURIComponent(booking.travelDate)}`
    : `/trains/${train.trainId}`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 rounded-[4px] text-[13px] font-medium text-rail transition-colors hover:text-rail-deep focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to train
        </Link>

        <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-steel bg-timetable px-3 py-1.5 font-mono text-[11px] font-medium text-graphite/75">
          <Ticket aria-hidden="true" className="size-3.5 text-signal" />
          Booking saved · {booking.id.slice(-6).toUpperCase()}
        </span>
      </div>

      <header>
        <p className="font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
          Checkout / Step 2 of 2
        </p>
        <h1 className="mt-2 text-[28px] leading-tight font-semibold tracking-[-0.025em] text-graphite sm:text-[32px]">
          Review &amp; pay
        </h1>
        <p className="mt-2 max-w-[600px] text-[14px] leading-relaxed text-graphite/60">
          {isUnpaid
            ? "Your booking is saved and waiting for payment. Check the journey, passengers, and fare below, then continue to the payment gateway."
            : `This booking is marked ${status.label.toLowerCase()}. Review the saved journey and passenger details below.`}
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-start">
        <div className="space-y-5">
          <Card className={cn(cardClass, "overflow-hidden")}>
            <div aria-hidden="true" className="h-[3px] bg-signal" />
            <CardHeader className="border-b border-steel-soft bg-rail px-6 py-5 text-white">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.14em] text-white/65 uppercase">
                    Journey summary
                  </p>
                  <CardTitle className="mt-1 flex flex-wrap items-center gap-2.5 text-[22px] font-semibold tracking-[-0.02em] text-white">
                    <TrainFront
                      aria-hidden="true"
                      className="size-5 text-signal"
                    />
                    {train.trainName}
                    <span className="font-mono text-[14px] font-medium text-white/75">
                      #{train.trainCode}
                    </span>
                  </CardTitle>
                  <CardDescription className="mt-1 text-[13px] text-white/75">
                    {train.origin} → {train.destination} · Single Class (2+2)
                  </CardDescription>
                </div>

                <Badge
                  variant="outline"
                  className="border-white/25 bg-white/10 font-mono text-[10px] tracking-[0.1em] text-white/85 uppercase"
                >
                  {status.label}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="px-6 py-6">
              <div className="flex items-center gap-4">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.1em] text-graphite/50 uppercase">
                    Departure (BST)
                  </p>
                  <p className="mt-1 font-mono text-[28px] leading-none font-semibold text-graphite tabular-nums">
                    {train.departureTime || "—"}
                  </p>
                  <p className="mt-2 text-[15px] font-semibold text-graphite">
                    {train.origin || "—"}
                  </p>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-center font-mono text-[10px] tracking-[0.06em] text-graphite/45 uppercase">
                    {duration}
                  </p>
                  <div
                    aria-hidden="true"
                    className="mt-2 flex w-full items-center"
                  >
                    <span className="size-2.5 shrink-0 rounded-full bg-rail" />
                    <span className="h-[2px] flex-1 bg-rail/30" />
                    <span className="size-2.5 shrink-0 rounded-full bg-signal" />
                  </div>
                  <p className="mt-1.5 text-center font-mono text-[10px] tracking-[0.06em] text-signal-deep uppercase">
                    {overnight ? "Overnight · +1 day" : "Same-day arrival"}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-mono text-[10px] tracking-[0.1em] text-graphite/50 uppercase">
                    Arrival (BST)
                  </p>
                  <p className="mt-1 font-mono text-[28px] leading-none font-semibold text-graphite tabular-nums">
                    {train.arrivalTime || "—"}
                    {overnight ? (
                      <span className="ml-1.5 align-top font-mono text-[12px] font-medium text-signal-deep">
                        +1d
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-2 text-[15px] font-semibold text-graphite">
                    {train.destination || "—"}
                  </p>
                </div>
              </div>

              <Separator className="my-6 bg-steel-soft" />

              <dl className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-[8px] border border-steel-soft bg-concourse/35 px-4 py-3.5">
                  <dt className={labelClass}>Boarding date</dt>
                  <dd className="mt-1.5 flex items-center gap-1.5 text-[14px] font-semibold text-graphite">
                    <Calendar
                      aria-hidden="true"
                      className="size-3.5 text-signal"
                    />
                    {formatTravelDate(booking.travelDate)}
                  </dd>
                </div>

                <div className="rounded-[8px] border border-steel-soft bg-concourse/35 px-4 py-3.5">
                  <dt className={labelClass}>Seats</dt>
                  <dd className="mt-1.5 flex items-center gap-1.5 font-mono text-[14px] font-semibold text-graphite tabular-nums">
                    <Users
                      aria-hidden="true"
                      className="size-3.5 text-signal"
                    />
                    {booking.seatNumbers.join(", ")}
                  </dd>
                </div>

                <div className="rounded-[8px] border border-steel-soft bg-concourse/35 px-4 py-3.5">
                  <dt className={labelClass}>Class</dt>
                  <dd className="mt-1.5 flex items-center gap-1.5 text-[14px] font-semibold text-graphite">
                    <Clock
                      aria-hidden="true"
                      className="size-3.5 text-signal"
                    />
                    Single flat · 2+2
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card className={cardClass}>
            <CardHeader className="border-b border-steel-soft px-6 py-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-[18px] font-semibold tracking-[-0.02em] text-graphite">
                    Passengers
                  </CardTitle>
                  <CardDescription className="mt-1 text-[13px] leading-relaxed text-graphite/60">
                    {booking.seatCount}{" "}
                    {booking.seatCount === 1 ? "seat" : "seats"} on one booking,
                    one reference.
                  </CardDescription>
                </div>
                <Badge
                  variant="outline"
                  className="border-steel bg-concourse font-mono text-[10px] tracking-[0.08em] text-graphite/70 uppercase"
                >
                  {booking.seatCount} / 100 seats
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="px-6 py-5">
              <ul className="divide-y divide-steel-soft">
                {booking.passengers.map((passenger, index) => (
                  <li
                    key={`${passenger.seatNumber}-${index}`}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-[4px] border border-steel bg-concourse font-mono text-[13px] font-semibold text-rail tabular-nums">
                        {passenger.seatNumber}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-graphite">
                          {passenger.name}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] tracking-[0.08em] text-graphite/45 uppercase">
                          Passenger {index + 1} · Seat {passenger.seatNumber}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-steel-soft bg-concourse/60 px-2.5 py-1 font-mono text-[10px] tracking-[0.06em] text-graphite/60 uppercase">
                      <UserRound
                        aria-hidden="true"
                        className="size-3 text-signal"
                      />
                      {seatPosition(passenger.seatNumber)}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className={cardClass}>
            <CardHeader className="border-b border-steel-soft px-6 py-5">
              <CardTitle className="text-[18px] font-semibold tracking-[-0.02em] text-graphite">
                Ticket holder
              </CardTitle>
              <CardDescription className="mt-1 text-[13px] leading-relaxed text-graphite/60">
                Booked from the signed-in RailExpress account.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-6 py-5">
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className={labelClass}>Passenger</dt>
                  <dd className="mt-1 text-[14px] font-medium break-words text-graphite">
                    {booking.customer.name}
                  </dd>
                </div>
                <div>
                  <dt className={labelClass}>Email</dt>
                  <dd className="mt-1 text-[14px] break-all text-graphite">
                    {booking.customer.email}
                  </dd>
                </div>
                <div>
                  <dt className={labelClass}>Booking reference</dt>
                  <dd className="mt-1 font-mono text-[12px] break-all text-graphite">
                    {booking.id}
                  </dd>
                </div>
                <div>
                  <dt className={labelClass}>Saved at</dt>
                  <dd className="mt-1 text-[14px] text-graphite">
                    {formatTimestamp(booking.createdAt)}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>

        <Card className={cn(cardClass, "lg:sticky lg:top-24")}>
          <CardHeader className="border-b border-steel-soft px-5 py-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle className="text-[16px] font-semibold tracking-[-0.01em] text-graphite">
                  Fare summary
                </CardTitle>
                <CardDescription className="mt-0.5 text-[12px] text-graphite/55">
                  Server-verified booking amount
                </CardDescription>
              </div>
              <Badge
                variant="outline"
                className={cn(
                  "shrink-0 font-mono text-[10px] tracking-[0.06em] uppercase",
                  status.className
                )}
              >
                {status.label}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 px-5 py-5">
            <dl className="space-y-2.5 text-[13px]">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-graphite/60">
                  {booking.seatCount === 1 ? "Ticket" : "Tickets"}
                </dt>
                <dd className="font-mono font-medium text-graphite tabular-nums">
                  {booking.seatCount}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-graphite/60">Fare per seat</dt>
                <dd className="font-mono font-medium text-graphite tabular-nums">
                  {unitFare !== null ? formatBdt(unitFare) : "Not set"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-graphite/60">Booking fee</dt>
                <dd className="font-mono font-medium text-graphite tabular-nums">
                  0 BDT
                </dd>
              </div>
            </dl>

            <Separator className="bg-steel-soft" />

            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[13px] font-medium text-graphite">
                Total due
              </span>
              <span className="font-mono text-[22px] leading-none font-semibold text-graphite tabular-nums">
                {totalFare !== null ? formatBdt(totalFare) : "Not quoted"}
              </span>
            </div>

            {totalFare === null ? (
              <p className="text-[11px] leading-relaxed text-graphite/50">
                A fare isn&apos;t attached to this booking yet. It will be
                calculated server-side once online payment goes live.
              </p>
            ) : null}

            <Alert className="border-destructive/25 bg-destructive/5 text-destructive">
              <ShieldAlert aria-hidden="true" />
              <AlertTitle className="text-[12px] font-semibold">
                All confirmed tickets are final
              </AlertTitle>
              <AlertDescription className="text-[11px] leading-relaxed text-destructive/90">
                No cancellations and no refunds once a booking is confirmed.
              </AlertDescription>
            </Alert>

            <div className="space-y-2.5">
              {isUnpaid ? (
                <Button
                  type="button"
                  onClick={handlePayNow}
                  disabled={isStartingPayment}
                  aria-busy={isStartingPayment || undefined}
                  className="h-12 w-full gap-2 rounded-[4px] bg-signal px-4 text-[14px] font-semibold text-white hover:bg-signal-deep disabled:opacity-60"
                >
                  {isStartingPayment ? (
                    <Loader2
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                  ) : (
                    <CreditCard aria-hidden="true" className="size-4" />
                  )}
                  {isStartingPayment
                    ? "Connecting to SSLCommerz…"
                    : totalFare !== null
                      ? `Pay ${formatBdt(totalFare)} now`
                      : "Pay now"}
                </Button>
              ) : (
                <Alert className="border-steel bg-concourse text-graphite">
                  <Info aria-hidden="true" className="text-signal" />
                  <AlertTitle className="text-[12px] font-semibold">
                    No payment step needed
                  </AlertTitle>
                  <AlertDescription className="text-[11px] leading-relaxed text-graphite/70">
                    This booking is marked {status.label.toLowerCase()}, so
                    there is nothing to pay here.
                  </AlertDescription>
                </Alert>
              )}

              {paymentError ? (
                <Alert variant="destructive">
                  <CircleAlert aria-hidden="true" />
                  <AlertDescription className="text-[11px] leading-relaxed">
                    {paymentError}
                  </AlertDescription>
                </Alert>
              ) : null}

              <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-graphite/50">
                <Lock
                  aria-hidden="true"
                  className="mt-px size-3 shrink-0 text-signal"
                />
                Seats are locked only after payment confirmation. No temporary
                hold is placed at checkout.
              </p>
            </div>

            <Link
              href={backHref}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-[4px] border border-steel bg-timetable px-4 py-2.5 text-[12px] font-semibold text-graphite transition-colors hover:border-rail hover:bg-concourse hover:text-rail focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none"
            >
              Change seats
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
