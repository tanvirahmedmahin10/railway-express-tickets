"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { type FormEvent, useMemo, useState } from "react"
import {
  Check,
  CheckCircle2,
  CircleAlert,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Ticket,
  UserRound,
  X,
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { authClient } from "@/lib/auth-client"
import { withNextParam } from "@/lib/auth-redirect"
import { formatTrainFare, type PublicTrainRecord } from "@/lib/trains"
import { cn } from "@/lib/utils"

export type BookingPassengerEntry = {
  index: number
  name: string
  seatNumber: number
}

export type BookingFormPayload = {
  trainId: string
  trainCode: string
  trainName: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  travelDate: string
  ticketCount: number
  seatNumbers: number[]
  seatCount: number
  passengers: BookingPassengerEntry[]
  acceptedFinalSale: boolean
}

type SavedBookingSummary = {
  id: string
  status: string
}

type CreateBookingResponse = {
  data?: {
    id?: string
    status?: string
  }
  error?: {
    code?: string
    message?: string
  }
}

type BookingDraft = {
  travelDate: string
  ticketCount: number
  passengerNames: string[]
  seatNumbers: number[]
  acceptedFinalSale: boolean
}

type FieldErrors = {
  travelDate?: string
  ticketCount?: string
  seatNumbers?: string
  acceptedFinalSale?: string
  passengerNames?: Record<number, string>
}

const labelClass =
  "font-mono text-[10px] font-medium tracking-[0.12em] text-graphite/65 uppercase"

const helperClass = "mt-1.5 text-[11px] leading-relaxed text-graphite/45"

const inputClass =
  "h-11 w-full rounded-[4px] border-steel bg-timetable px-3.5 text-[15px] text-graphite placeholder:text-graphite/35 focus-visible:border-signal focus-visible:ring-2 focus-visible:ring-signal/20 aria-invalid:border-destructive aria-invalid:ring-destructive/15 dark:bg-timetable"

const cardClass = "gap-0 rounded-[10px] bg-timetable py-0 ring-steel"

function resizePassengerNames(current: string[], targetCount: number) {
  const next = current.slice(0, targetCount)
  while (next.length < targetCount) {
    next.push("")
  }
  return next
}

function validateDraft(
  draft: BookingDraft,
  resolvedNames: string[],
  maxSeats: number
): FieldErrors {
  const errors: FieldErrors = {}

  if (!draft.travelDate) {
    errors.travelDate = "Select a travel date (Asia/Dhaka)."
  }

  if (
    !Number.isInteger(draft.ticketCount) ||
    draft.ticketCount < 1 ||
    draft.ticketCount > maxSeats
  ) {
    errors.ticketCount = `Enter between 1 and ${maxSeats} tickets.`
  }

  if (draft.seatNumbers.length === 0) {
    errors.seatNumbers = "Select at least one seat to continue."
  } else if (draft.seatNumbers.length !== draft.ticketCount) {
    const remaining = draft.ticketCount - draft.seatNumbers.length
    errors.seatNumbers =
      remaining > 0
        ? `Select ${remaining} more ${remaining === 1 ? "seat" : "seats"} to match your ${draft.ticketCount} tickets (or use Auto-select).`
        : `You selected ${draft.seatNumbers.length} seats for ${draft.ticketCount} tickets.`
  }

  const nameErrors: Record<number, string> = {}
  for (let i = 0; i < draft.ticketCount; i += 1) {
    const trimmed = (resolvedNames[i] ?? "").trim()
    if (trimmed.length < 2 || trimmed.length > 100) {
      nameErrors[i] =
        `Enter full name for Passenger ${i + 1} (2–100 characters).`
    }
  }
  if (Object.keys(nameErrors).length > 0) {
    errors.passengerNames = nameErrors
  }

  if (!draft.acceptedFinalSale) {
    errors.acceptedFinalSale =
      "Confirm the final-sale policy before submitting."
  }

  return errors
}

export function TrainBookingForm({
  train,
  initialTravelDate = "",
  onSubmitBooking,
}: {
  train: PublicTrainRecord
  initialTravelDate?: string
  onSubmitBooking?: (payload: BookingFormPayload) => void
}) {
  const { data: session } = authClient.useSession()
  const sessionUser = session?.user
  const maxSeats = Math.max(1, Math.min(100, train.seatCapacity))

  const [draft, setDraft] = useState<BookingDraft>(() => ({
    travelDate: initialTravelDate,
    ticketCount: 1,
    passengerNames: [""],
    seatNumbers: [],
    acceptedFinalSale: false,
  }))
  const [firstPassengerTouched, setFirstPassengerTouched] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [savedBooking, setSavedBooking] = useState<SavedBookingSummary | null>(
    null
  )
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [authRequired, setAuthRequired] = useState(false)
  const [loginHref, setLoginHref] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const router = useRouter()

  function clearSubmissionFeedback() {
    setSavedBooking(null)
    setSubmitError(null)
    setAuthRequired(false)
    setLoginHref(null)
  }

  const effectivePassengerNames = resizePassengerNames(
    draft.passengerNames,
    draft.ticketCount
  )
  if (
    !firstPassengerTouched &&
    !effectivePassengerNames[0] &&
    sessionUser?.name
  ) {
    effectivePassengerNames[0] = sessionUser.name
  }

  const isTrainActive = train.status === "ACTIVE"

  const seatRows = useMemo(() => {
    const total = Math.max(0, Math.min(100, train.seatCapacity))
    const rows: number[][] = []

    for (let start = 1; start <= total; start += 4) {
      const row: number[] = []
      for (let seat = start; seat < start + 4 && seat <= total; seat += 1) {
        row.push(seat)
      }
      rows.push(row)
    }

    return rows
  }, [train.seatCapacity])

  function updateTicketCount(nextCount: number) {
    if (!isTrainActive) {
      return
    }

    const clamped = Math.max(1, Math.min(maxSeats, Math.trunc(nextCount)))
    clearSubmissionFeedback()
    setErrors((current) => ({
      ...current,
      ticketCount: undefined,
      seatNumbers: undefined,
      passengerNames: undefined,
    }))
    setDraft((current) => ({
      ...current,
      ticketCount: clamped,
      passengerNames: resizePassengerNames(current.passengerNames, clamped),
      seatNumbers:
        current.seatNumbers.length > clamped
          ? current.seatNumbers.slice(0, clamped)
          : current.seatNumbers,
    }))
  }

  function updatePassengerName(index: number, value: string) {
    if (!isTrainActive) {
      return
    }

    if (index === 0) {
      setFirstPassengerTouched(true)
    }

    clearSubmissionFeedback()
    setErrors((current) => {
      if (!current.passengerNames?.[index]) {
        return current
      }

      const nextNameErrors = { ...current.passengerNames }
      delete nextNameErrors[index]
      return {
        ...current,
        passengerNames:
          Object.keys(nextNameErrors).length > 0 ? nextNameErrors : undefined,
      }
    })
    setDraft((current) => {
      const nextNames = resizePassengerNames(
        current.passengerNames,
        current.ticketCount
      )
      nextNames[index] = value
      return { ...current, passengerNames: nextNames }
    })
  }

  function autoSelectSeats() {
    if (!isTrainActive) {
      return
    }

    clearSubmissionFeedback()
    setErrors((current) => ({ ...current, seatNumbers: undefined }))
    setDraft((current) => {
      const next = [...current.seatNumbers]

      for (
        let seat = 1;
        seat <= maxSeats && next.length < current.ticketCount;
        seat += 1
      ) {
        if (!next.includes(seat)) {
          next.push(seat)
        }
      }

      next.sort((a, b) => a - b)
      return { ...current, seatNumbers: next }
    })
  }

  function clearSeats() {
    if (!isTrainActive) {
      return
    }

    clearSubmissionFeedback()
    setErrors((current) => ({ ...current, seatNumbers: undefined }))
    setDraft((current) => ({ ...current, seatNumbers: [] }))
  }

  function toggleSeat(seatNumber: number) {
    if (!isTrainActive) {
      return
    }

    clearSubmissionFeedback()
    setErrors((current) => ({
      ...current,
      ticketCount: undefined,
      seatNumbers: undefined,
    }))
    setDraft((current) => {
      const exists = current.seatNumbers.includes(seatNumber)
      const nextSeats = exists
        ? current.seatNumbers.filter((n) => n !== seatNumber)
        : [...current.seatNumbers, seatNumber].sort((a, b) => a - b)

      // Never cap seat selection: clicking extra seats expands ticketCount & passenger inputs.
      const nextTicketCount =
        nextSeats.length > current.ticketCount
          ? nextSeats.length
          : current.ticketCount

      return {
        ...current,
        ticketCount: nextTicketCount,
        passengerNames: resizePassengerNames(
          current.passengerNames,
          nextTicketCount
        ),
        seatNumbers: nextSeats,
      }
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isTrainActive || isSubmitting) {
      return
    }

    const resolvedDraft: BookingDraft = {
      ...draft,
      passengerNames: effectivePassengerNames,
    }

    const nextErrors = validateDraft(
      resolvedDraft,
      effectivePassengerNames,
      maxSeats
    )
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      clearSubmissionFeedback()
      return
    }

    const sortedSeats = [...resolvedDraft.seatNumbers].sort((a, b) => a - b)
    const passengers: BookingPassengerEntry[] = sortedSeats.map(
      (seatNumber, idx) => ({
        index: idx + 1,
        name: (effectivePassengerNames[idx] ?? "").trim(),
        seatNumber,
      })
    )

    const payload: BookingFormPayload = {
      trainId: train.id,
      trainCode: train.code,
      trainName: train.name,
      origin: train.origin,
      destination: train.destination,
      departureTime: train.departureTime,
      arrivalTime: train.arrivalTime,
      travelDate: resolvedDraft.travelDate,
      ticketCount: sortedSeats.length,
      seatNumbers: sortedSeats,
      seatCount: sortedSeats.length,
      passengers,
      acceptedFinalSale: resolvedDraft.acceptedFinalSale,
    }

    clearSubmissionFeedback()

    if (!sessionUser) {
      setAuthRequired(true)
      setSubmitError("You need to sign in to save this booking.")
      setLoginHref(
        withNextParam(
          "/login",
          `${window.location.pathname}${window.location.search}`
        )
      )
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch("/api/v1/bookings", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          trainId: payload.trainId,
          travelDate: payload.travelDate,
          seatNumbers: payload.seatNumbers,
          passengers: payload.passengers.map(({ name, seatNumber }) => ({
            name,
            seatNumber,
          })),
        }),
      })

      const body = (await response
        .json()
        .catch(() => null)) as CreateBookingResponse | null

      if (!response.ok || !body?.data?.id) {
        if (response.status === 401 || body?.error?.code === "UNAUTHORIZED") {
          setAuthRequired(true)
          setLoginHref(
            withNextParam(
              "/login",
              `${window.location.pathname}${window.location.search}`
            )
          )
        }

        setSubmitError(
          body?.error?.message ??
            "Could not save the booking. Please try again."
        )
        return
      }

      setSavedBooking({
        id: body.data.id,
        status: body.data.status ?? "UNPAID",
      })
      onSubmitBooking?.(payload)
      router.replace(`/bookings?created=${encodeURIComponent(body.data.id)}`)
    } catch {
      setSubmitError(
        "Could not reach the server. Check your connection and try again."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleReset() {
    setDraft({
      travelDate: initialTravelDate,
      ticketCount: 1,
      passengerNames: [""],
      seatNumbers: [],
      acceptedFinalSale: false,
    })
    setFirstPassengerTouched(false)
    setErrors({})
    clearSubmissionFeedback()
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <Card className={cardClass}>
        <CardHeader className="border-b border-steel-soft px-6 py-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[19px] font-semibold tracking-[-0.02em] text-graphite">
                Passenger & booking details
              </CardTitle>
              <CardDescription className="mt-1 text-[13px] leading-relaxed text-graphite/60">
                Choose the number of tickets, select seats on the 2+2 coach
                grid, and enter passenger names.
              </CardDescription>
            </div>
            <Badge
              variant="outline"
              className="border-steel bg-concourse font-mono text-[10px] tracking-[0.08em] text-graphite/70 uppercase"
            >
              Single Class · 2+2
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="px-6 py-6">
          {!isTrainActive ? (
            <Alert variant="destructive" className="mb-6">
              <CircleAlert aria-hidden="true" />
              <AlertTitle className="text-[13px] font-semibold">
                Train is inactive
              </AlertTitle>
              <AlertDescription className="text-[12px] leading-relaxed">
                This train is currently marked inactive and cannot accept new
                bookings.
              </AlertDescription>
            </Alert>
          ) : null}

          {savedBooking ? (
            <Alert className="mb-6 border-signal/30 bg-signal-soft text-graphite">
              <CheckCircle2 className="text-signal" aria-hidden="true" />
              <AlertTitle className="text-[13px] font-semibold text-graphite">
                Booking saved — opening payment
              </AlertTitle>
              <AlertDescription className="text-[12px] leading-relaxed text-graphite/75">
                Booking ID{" "}
                <span className="font-mono font-semibold break-all text-graphite">
                  {savedBooking.id}
                </span>
                . Status:{" "}
                <span className="font-mono font-semibold text-signal-deep">
                  {savedBooking.status}
                </span>
                . Taking you to the payment page…
              </AlertDescription>
            </Alert>
          ) : null}

          {submitError ? (
            <Alert variant="destructive" className="mb-6">
              <CircleAlert aria-hidden="true" />
              <AlertTitle className="text-[13px] font-semibold">
                Could not save the booking
              </AlertTitle>
              <AlertDescription className="text-[12px] leading-relaxed">
                {submitError}
                {authRequired && loginHref ? (
                  <>
                    {" "}
                    <Link
                      href={loginHref}
                      className="font-semibold underline underline-offset-2"
                    >
                      Sign in to continue
                    </Link>
                    .
                  </>
                ) : null}
              </AlertDescription>
            </Alert>
          ) : null}

          <form noValidate onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-3">
              <div>
                <Label htmlFor="booking-origin" className={labelClass}>
                  Origin
                </Label>
                <Input
                  id="booking-origin"
                  value={train.origin || "—"}
                  readOnly
                  disabled
                  className={cn(
                    inputClass,
                    "mt-2 bg-concourse/60 font-medium text-graphite/80"
                  )}
                />
              </div>

              <div>
                <Label htmlFor="booking-destination" className={labelClass}>
                  Destination
                </Label>
                <Input
                  id="booking-destination"
                  value={train.destination || "—"}
                  readOnly
                  disabled
                  className={cn(
                    inputClass,
                    "mt-2 bg-concourse/60 font-medium text-graphite/80"
                  )}
                />
              </div>

              <div>
                <Label htmlFor="booking-travel-date" className={labelClass}>
                  Travel date (BST)
                </Label>
                <Input
                  id="booking-travel-date"
                  name="travelDate"
                  type="date"
                  value={draft.travelDate}
                  disabled={!isTrainActive}
                  onChange={(event) => {
                    setDraft((current) => ({
                      ...current,
                      travelDate: event.target.value,
                    }))
                    clearSubmissionFeedback()
                    setErrors((current) => ({
                      ...current,
                      travelDate: undefined,
                    }))
                  }}
                  aria-invalid={Boolean(errors.travelDate)}
                  aria-describedby={
                    errors.travelDate ? "booking-travel-date-error" : undefined
                  }
                  className={cn(
                    inputClass,
                    "mt-2 font-mono [color-scheme:light]"
                  )}
                />
                {errors.travelDate ? (
                  <p
                    id="booking-travel-date-error"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive"
                  >
                    <CircleAlert
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                    {errors.travelDate}
                  </p>
                ) : (
                  <p className={helperClass}>Asia/Dhaka boarding date.</p>
                )}
              </div>
            </div>

            <Separator className="bg-steel-soft" />

            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-4 rounded-[8px] border border-steel-soft bg-concourse/45 px-4 py-4">
                <div>
                  <Label htmlFor="ticket-count" className={labelClass}>
                    Number of tickets (1–{maxSeats}, no per-person limit)
                  </Label>
                  <div className="mt-2 flex items-center gap-2">
                    <Button
                      type="button"
                      variant="rail-outline"
                      size="icon"
                      disabled={!isTrainActive || draft.ticketCount <= 1}
                      onClick={() => updateTicketCount(draft.ticketCount - 1)}
                      aria-label="Decrease number of tickets"
                      className="size-10 rounded-[4px]"
                    >
                      <Minus aria-hidden="true" className="size-4" />
                    </Button>
                    <Input
                      id="ticket-count"
                      name="ticketCount"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={maxSeats}
                      step={1}
                      value={draft.ticketCount}
                      disabled={!isTrainActive}
                      onChange={(event) => {
                        const parsed = Number.parseInt(event.target.value, 10)
                        if (Number.isFinite(parsed)) {
                          updateTicketCount(parsed)
                        }
                      }}
                      aria-invalid={Boolean(errors.ticketCount)}
                      className="h-10 w-20 rounded-[4px] border-steel bg-timetable text-center font-mono text-[15px] font-semibold text-graphite tabular-nums"
                    />
                    <Button
                      type="button"
                      variant="rail-outline"
                      size="icon"
                      disabled={!isTrainActive || draft.ticketCount >= maxSeats}
                      onClick={() => updateTicketCount(draft.ticketCount + 1)}
                      aria-label="Increase number of tickets"
                      className="size-10 rounded-[4px]"
                    >
                      <Plus aria-hidden="true" className="size-4" />
                    </Button>
                  </div>
                  <p className={helperClass}>
                    Book one or multiple tickets. A passenger name field is
                    added for each ticket below.
                  </p>
                  {errors.ticketCount ? (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive">
                      <CircleAlert
                        aria-hidden="true"
                        className="size-3.5 shrink-0"
                      />
                      {errors.ticketCount}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="rail-outline"
                    size="sm"
                    disabled={
                      !isTrainActive ||
                      draft.seatNumbers.length >= draft.ticketCount
                    }
                    onClick={autoSelectSeats}
                    className="h-9 gap-1.5 rounded-[4px] px-3 text-[12px]"
                  >
                    <Sparkles aria-hidden="true" className="size-3.5" />
                    Auto-select{" "}
                    {Math.max(
                      0,
                      draft.ticketCount - draft.seatNumbers.length
                    )}{" "}
                    {draft.ticketCount - draft.seatNumbers.length === 1
                      ? "seat"
                      : "seats"}
                  </Button>
                  {draft.seatNumbers.length > 0 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={!isTrainActive}
                      onClick={clearSeats}
                      className="h-9 rounded-[4px] px-2.5 text-[12px] text-graphite/65"
                    >
                      Clear seats
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <p className={labelClass}>
                    Passenger names ({draft.ticketCount}{" "}
                    {draft.ticketCount === 1 ? "passenger" : "passengers"})
                  </p>
                  <p className="mt-1 text-[12px] text-graphite/60">
                    Passenger 1 defaults to your signed-in account name and can
                    be changed anytime.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {effectivePassengerNames.map((passengerName, index) => {
                    const seatNumber = draft.seatNumbers[index]
                    const fieldError = errors.passengerNames?.[index]
                    const inputId = `passenger-name-${index + 1}`
                    const errorId = `passenger-name-${index + 1}-error`

                    return (
                      <div key={index}>
                        <div className="flex items-center justify-between gap-2">
                          <Label htmlFor={inputId} className={labelClass}>
                            Passenger {index + 1}
                            {index === 0 ? " (Signed-in user)" : ""}
                          </Label>
                          {seatNumber ? (
                            <span className="font-mono text-[10px] font-medium text-signal-deep">
                              Seat {seatNumber}
                            </span>
                          ) : null}
                        </div>
                        <Input
                          id={inputId}
                          name={`passengerName_${index + 1}`}
                          type="text"
                          value={passengerName}
                          disabled={!isTrainActive}
                          onChange={(event) =>
                            updatePassengerName(index, event.target.value)
                          }
                          maxLength={100}
                          autoComplete={index === 0 ? "name" : "off"}
                          placeholder={
                            index === 0
                              ? "Your full name (editable)"
                              : `Full name for Passenger ${index + 1}`
                          }
                          aria-invalid={Boolean(fieldError)}
                          aria-describedby={fieldError ? errorId : undefined}
                          className={cn(inputClass, "mt-2")}
                        />
                        {fieldError ? (
                          <p
                            id={errorId}
                            className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive"
                          >
                            <CircleAlert
                              aria-hidden="true"
                              className="size-3.5 shrink-0"
                            />
                            {fieldError}
                          </p>
                        ) : index === 0 ? (
                          <p className={helperClass}>
                            Pre-filled from your account. You can change it if
                            booking for someone else.
                          </p>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              </div>

              <Separator className="bg-steel-soft" />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className={labelClass}>
                    Choose seats ({draft.seatNumbers.length} of{" "}
                    {draft.ticketCount} selected)
                  </p>
                  <p className="mt-1 text-[12px] text-graphite/60">
                    Click any seats on the 2+2 coach layout for your{" "}
                    {draft.ticketCount}{" "}
                    {draft.ticketCount === 1 ? "ticket" : "tickets"}.
                  </p>
                </div>

                <div className="flex items-center gap-4 text-[11px] text-graphite/65">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex size-4 items-center justify-center rounded-[3px] border border-rail/50 bg-timetable font-mono text-[9px] text-graphite">
                      1
                    </span>
                    Available
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex size-4 items-center justify-center rounded-[3px] bg-signal text-white">
                      <Check aria-hidden="true" className="size-2.5" />
                    </span>
                    Selected
                  </span>
                </div>
              </div>

              <div className="mt-3 max-h-[360px] overflow-y-auto rounded-[8px] border border-steel-soft bg-concourse/50 p-4">
                <div className="mx-auto max-w-[300px] space-y-2">
                  <div className="grid grid-cols-[1fr_1fr_28px_1fr_1fr] gap-2 text-center font-mono text-[9px] tracking-[0.1em] text-graphite/45 uppercase">
                    <span>Win</span>
                    <span>Ais</span>
                    <span>Aisle</span>
                    <span>Ais</span>
                    <span>Win</span>
                  </div>

                  {seatRows.map((row, rowIndex) => (
                    <div
                      key={rowIndex}
                      className="grid grid-cols-[1fr_1fr_28px_1fr_1fr] items-center gap-2"
                    >
                      {[0, 1].map((col) => {
                        const seatNum = row[col]
                        if (!seatNum) {
                          return <span key={col} />
                        }

                        const selected = draft.seatNumbers.includes(seatNum)
                        return (
                          <SeatTile
                            key={seatNum}
                            seatNumber={seatNum}
                            selected={selected}
                            disabled={!isTrainActive}
                            onToggle={toggleSeat}
                          />
                        )
                      })}

                      <span
                        aria-hidden="true"
                        className="text-center font-mono text-[9px] text-graphite/35"
                      >
                        R{rowIndex + 1}
                      </span>

                      {[2, 3].map((col) => {
                        const seatNum = row[col]
                        if (!seatNum) {
                          return <span key={col} />
                        }

                        const selected = draft.seatNumbers.includes(seatNum)
                        return (
                          <SeatTile
                            key={seatNum}
                            seatNumber={seatNum}
                            selected={selected}
                            disabled={!isTrainActive}
                            onToggle={toggleSeat}
                          />
                        )
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {errors.seatNumbers ? (
                <p className="mt-2 flex items-center gap-1.5 text-[12px] text-destructive">
                  <CircleAlert
                    aria-hidden="true"
                    className="size-3.5 shrink-0"
                  />
                  {errors.seatNumbers}
                </p>
              ) : null}
            </div>

            <div className="rounded-[6px] border border-steel bg-concourse/45 p-4">
              <label className="flex cursor-pointer items-start gap-3 text-[13px] leading-relaxed text-graphite/85">
                <input
                  type="checkbox"
                  checked={draft.acceptedFinalSale}
                  disabled={!isTrainActive}
                  onChange={(event) => {
                    setDraft((current) => ({
                      ...current,
                      acceptedFinalSale: event.target.checked,
                    }))
                    clearSubmissionFeedback()
                    setErrors((current) => ({
                      ...current,
                      acceptedFinalSale: undefined,
                    }))
                  }}
                  className="mt-1 size-4 shrink-0 rounded border-steel accent-signal"
                />
                <span>
                  I understand all confirmed bookings are final (no
                  cancellations and no refunds) and seats are allocated only
                  upon backend payment confirmation.
                </span>
              </label>

              {errors.acceptedFinalSale ? (
                <p className="mt-2 flex items-center gap-1.5 text-[12px] text-destructive">
                  <CircleAlert
                    aria-hidden="true"
                    className="size-3.5 shrink-0"
                  />
                  {errors.acceptedFinalSale}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                type="submit"
                variant="rail"
                disabled={
                  !isTrainActive || isSubmitting || Boolean(savedBooking)
                }
                aria-busy={isSubmitting || undefined}
                className="h-11 gap-2 rounded-[4px] bg-signal px-5 text-[14px] font-semibold text-white hover:bg-signal-deep"
              >
                {isSubmitting ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : (
                  <Ticket aria-hidden="true" className="size-4" />
                )}
                {isSubmitting
                  ? "Saving booking…"
                  : savedBooking
                    ? "Opening payment…"
                    : "Save & continue"}
              </Button>

              <Button
                type="button"
                variant="rail-outline"
                onClick={handleReset}
                className="h-11 gap-2 rounded-[4px] px-4 text-[14px] font-semibold"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                Reset form
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <aside className="space-y-5">
        <Card className={cardClass}>
          <CardHeader className="border-b border-steel-soft px-5 py-5">
            <CardTitle className="text-[16px] font-semibold tracking-[-0.01em] text-graphite">
              Booking summary
            </CardTitle>
            <CardDescription className="mt-1 text-[12px] leading-relaxed text-graphite/55">
              Live summary of your current form inputs.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 px-5 py-5">
            <dl className="space-y-3 text-[13px]">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-graphite/55">Train</dt>
                <dd className="text-right font-semibold text-graphite">
                  {train.name} (#{train.code})
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-graphite/55">Route</dt>
                <dd className="text-right font-medium text-graphite">
                  {train.origin} → {train.destination}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-graphite/55">Schedule</dt>
                <dd className="text-right font-mono text-[12px] text-graphite tabular-nums">
                  {train.departureTime} – {train.arrivalTime} BST
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-graphite/55">Travel date</dt>
                <dd className="text-right font-mono text-[12px] text-graphite">
                  {draft.travelDate || "Not selected"}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-graphite/55">Tickets</dt>
                <dd className="text-right font-mono text-[13px] font-semibold text-graphite tabular-nums">
                  {draft.ticketCount}{" "}
                  {draft.ticketCount === 1 ? "ticket" : "tickets"}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-graphite/55">Fare per seat</dt>
                <dd className="text-right font-mono text-[13px] font-medium text-graphite tabular-nums">
                  {formatTrainFare(train.fareBdt)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-steel-soft pt-3">
                <dt className="font-semibold text-graphite">Total price</dt>
                <dd className="text-right font-mono text-[18px] font-semibold text-graphite tabular-nums">
                  {formatTrainFare(train.fareBdt * draft.ticketCount)}
                </dd>
              </div>
            </dl>

            <Separator className="bg-steel-soft" />

            <div>
              <p className={labelClass}>Passengers ({draft.ticketCount})</p>
              <ul className="mt-2.5 space-y-2">
                {effectivePassengerNames.map((passengerName, index) => {
                  const seatNumber = draft.seatNumbers[index]
                  return (
                    <li
                      key={index}
                      className="flex items-center justify-between gap-2 rounded-[4px] border border-steel-soft bg-concourse/40 px-2.5 py-2 text-[12px]"
                    >
                      <span className="flex min-w-0 items-center gap-1.5 text-graphite">
                        <UserRound
                          aria-hidden="true"
                          className="size-3.5 shrink-0 text-signal"
                        />
                        <span className="truncate font-medium">
                          {index + 1}.{" "}
                          {passengerName.trim() || "Name not entered"}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-graphite/65">
                        {seatNumber ? `Seat ${seatNumber}` : "No seat"}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>

            <Separator className="bg-steel-soft" />

            <div>
              <p className={labelClass}>
                Selected seats ({draft.seatNumbers.length} / {draft.ticketCount}
                )
              </p>
              {draft.seatNumbers.length === 0 ? (
                <p className="mt-2 text-[12px] text-graphite/50">
                  No seats selected yet.
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {draft.seatNumbers.map((seat) => (
                    <Badge
                      key={seat}
                      variant="outline"
                      className="gap-1 border-signal/35 bg-signal-soft pr-1.5 font-mono text-[11px] text-signal-deep"
                    >
                      Seat {seat}
                      <button
                        type="button"
                        onClick={() => toggleSeat(seat)}
                        aria-label={`Remove seat ${seat}`}
                        className="rounded-full p-0.5 hover:bg-signal/15"
                      >
                        <X aria-hidden="true" className="size-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </aside>
    </div>
  )
}

function SeatTile({
  seatNumber,
  selected,
  disabled,
  onToggle,
}: {
  seatNumber: number
  selected: boolean
  disabled: boolean
  onToggle: (seatNumber: number) => void
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      aria-label={`Seat ${seatNumber}, ${selected ? "selected" : "available"}`}
      onClick={() => onToggle(seatNumber)}
      className={cn(
        "flex h-11 w-full items-center justify-center gap-1 rounded-[4px] border font-mono text-[12px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        selected
          ? "border-signal-deep bg-signal text-white"
          : "border-rail/35 bg-timetable text-graphite hover:border-signal hover:bg-signal-soft/60"
      )}
    >
      {selected ? <Check aria-hidden="true" className="size-3" /> : null}
      {seatNumber}
    </button>
  )
}
