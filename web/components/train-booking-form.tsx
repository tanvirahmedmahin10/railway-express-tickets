"use client"

import { type FormEvent, useMemo, useState } from "react"
import {
  Check,
  CheckCircle2,
  CircleAlert,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Ticket,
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
import type { PublicTrainRecord } from "@/lib/trains"
import { cn } from "@/lib/utils"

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
  passenger: {
    name: string
    email: string
  }
  acceptedFinalSale: boolean
}

type BookingDraft = {
  travelDate: string
  passengerName: string
  passengerEmail: string
  ticketCount: number
  seatNumbers: number[]
  acceptedFinalSale: boolean
}

type FieldKey =
  | "travelDate"
  | "passengerName"
  | "passengerEmail"
  | "ticketCount"
  | "seatNumbers"
  | "acceptedFinalSale"

type FieldErrors = Partial<Record<FieldKey, string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const labelClass =
  "font-mono text-[10px] font-medium tracking-[0.12em] text-graphite/65 uppercase"

const helperClass = "mt-1.5 text-[11px] leading-relaxed text-graphite/45"

const inputClass =
  "h-11 w-full rounded-[4px] border-steel bg-timetable px-3.5 text-[15px] text-graphite placeholder:text-graphite/35 focus-visible:border-signal focus-visible:ring-2 focus-visible:ring-signal/20 aria-invalid:border-destructive aria-invalid:ring-destructive/15 dark:bg-timetable"

const cardClass = "gap-0 rounded-[10px] bg-timetable py-0 ring-steel"

function validateDraft(draft: BookingDraft, maxSeats: number): FieldErrors {
  const errors: FieldErrors = {}
  const name = draft.passengerName.trim()
  const email = draft.passengerEmail.trim()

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

  if (name.length < 2 || name.length > 100) {
    errors.passengerName = "Enter a full name between 2 and 100 characters."
  }

  if (!EMAIL_PATTERN.test(email)) {
    errors.passengerEmail = "Enter a valid email address for the e-ticket."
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
    passengerName: "",
    passengerEmail: "",
    ticketCount: 1,
    seatNumbers: [],
    acceptedFinalSale: false,
  }))
  const [nameTouched, setNameTouched] = useState(false)
  const [emailTouched, setEmailTouched] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submittedPayload, setSubmittedPayload] =
    useState<BookingFormPayload | null>(null)

  const effectiveName = nameTouched
    ? draft.passengerName
    : draft.passengerName || sessionUser?.name || ""
  const effectiveEmail = emailTouched
    ? draft.passengerEmail
    : draft.passengerEmail || sessionUser?.email || ""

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
    setSubmittedPayload(null)
    setErrors((current) => ({
      ...current,
      ticketCount: undefined,
      seatNumbers: undefined,
    }))
    setDraft((current) => ({
      ...current,
      ticketCount: clamped,
      // If user lowers ticket count below already-selected seats, trim the extra trailing seats.
      seatNumbers:
        current.seatNumbers.length > clamped
          ? current.seatNumbers.slice(0, clamped)
          : current.seatNumbers,
    }))
  }

  function autoSelectSeats() {
    if (!isTrainActive) {
      return
    }

    setSubmittedPayload(null)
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

    setSubmittedPayload(null)
    setErrors((current) => ({ ...current, seatNumbers: undefined }))
    setDraft((current) => ({ ...current, seatNumbers: [] }))
  }

  function toggleSeat(seatNumber: number) {
    if (!isTrainActive) {
      return
    }

    setSubmittedPayload(null)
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

      // Never cap seat selection: clicking additional seats expands ticketCount automatically.
      const nextTicketCount =
        nextSeats.length > current.ticketCount
          ? nextSeats.length
          : current.ticketCount

      return {
        ...current,
        ticketCount: nextTicketCount,
        seatNumbers: nextSeats,
      }
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isTrainActive) {
      return
    }

    const resolvedDraft: BookingDraft = {
      ...draft,
      passengerName: effectiveName,
      passengerEmail: effectiveEmail,
    }

    const nextErrors = validateDraft(resolvedDraft, maxSeats)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      setSubmittedPayload(null)
      return
    }

    const sortedSeats = [...resolvedDraft.seatNumbers].sort((a, b) => a - b)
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
      passenger: {
        name: resolvedDraft.passengerName.trim(),
        email: resolvedDraft.passengerEmail.trim(),
      },
      acceptedFinalSale: resolvedDraft.acceptedFinalSale,
    }

    // Event handler only — no API call to save the booking yet.
    console.log("Booking form submitted (local preview only):", payload)
    setSubmittedPayload(payload)
    onSubmitBooking?.(payload)
  }

  function handleReset() {
    setDraft({
      travelDate: initialTravelDate,
      passengerName: "",
      passengerEmail: "",
      ticketCount: 1,
      seatNumbers: [],
      acceptedFinalSale: false,
    })
    setNameTouched(false)
    setEmailTouched(false)
    setErrors({})
    setSubmittedPayload(null)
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
                Enter journey date, choose your seats on the 2+2 coach grid, and
                provide passenger contact details.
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

          {submittedPayload ? (
            <Alert className="mb-6 border-signal/30 bg-signal-soft text-graphite">
              <CheckCircle2 className="text-signal" aria-hidden="true" />
              <AlertTitle className="text-[13px] font-semibold text-graphite">
                Booking details captured (local preview — not saved yet)
              </AlertTitle>
              <AlertDescription className="text-[12px] leading-relaxed text-graphite/75">
                {submittedPayload.passenger.name} (
                {submittedPayload.passenger.email}) ·{" "}
                {submittedPayload.travelDate} (BST) ·{" "}
                {submittedPayload.ticketCount}{" "}
                {submittedPayload.ticketCount === 1 ? "ticket" : "tickets"} ·
                Seats: {submittedPayload.seatNumbers.join(", ")}. API submission
                is not connected yet; no booking or PNR has been created.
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
                    setSubmittedPayload(null)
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

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="passenger-name" className={labelClass}>
                  Passenger full name
                </Label>
                <Input
                  id="passenger-name"
                  name="passengerName"
                  type="text"
                  value={effectiveName}
                  disabled={!isTrainActive}
                  onChange={(event) => {
                    setNameTouched(true)
                    setDraft((current) => ({
                      ...current,
                      passengerName: event.target.value,
                    }))
                    setSubmittedPayload(null)
                    setErrors((current) => ({
                      ...current,
                      passengerName: undefined,
                    }))
                  }}
                  maxLength={100}
                  autoComplete="name"
                  placeholder="e.g. Rahim Uddin"
                  aria-invalid={Boolean(errors.passengerName)}
                  aria-describedby={
                    errors.passengerName ? "passenger-name-error" : undefined
                  }
                  className={cn(inputClass, "mt-2")}
                />
                {errors.passengerName ? (
                  <p
                    id="passenger-name-error"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive"
                  >
                    <CircleAlert
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                    {errors.passengerName}
                  </p>
                ) : (
                  <p className={helperClass}>
                    Name printed on the booking record and e-ticket.
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="passenger-email" className={labelClass}>
                  Passenger email
                </Label>
                <Input
                  id="passenger-email"
                  name="passengerEmail"
                  type="email"
                  value={effectiveEmail}
                  disabled={!isTrainActive}
                  onChange={(event) => {
                    setEmailTouched(true)
                    setDraft((current) => ({
                      ...current,
                      passengerEmail: event.target.value,
                    }))
                    setSubmittedPayload(null)
                    setErrors((current) => ({
                      ...current,
                      passengerEmail: undefined,
                    }))
                  }}
                  maxLength={120}
                  autoComplete="email"
                  placeholder="e.g. rahim@example.com"
                  aria-invalid={Boolean(errors.passengerEmail)}
                  aria-describedby={
                    errors.passengerEmail ? "passenger-email-error" : undefined
                  }
                  className={cn(inputClass, "mt-2")}
                />
                {errors.passengerEmail ? (
                  <p
                    id="passenger-email-error"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive"
                  >
                    <CircleAlert
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                    {errors.passengerEmail}
                  </p>
                ) : (
                  <p className={helperClass}>
                    Used for booking confirmation e-ticket delivery.
                  </p>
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
                    Book one or multiple tickets in a single booking. Selecting
                    extra seats on the grid automatically increases the ticket
                    count.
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
                    {Math.max(0, draft.ticketCount - draft.seatNumbers.length)}{" "}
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
                    setSubmittedPayload(null)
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
                disabled={!isTrainActive}
                className="h-11 gap-2 rounded-[4px] bg-signal px-5 text-[14px] font-semibold text-white hover:bg-signal-deep"
              >
                <Ticket aria-hidden="true" className="size-4" />
                Review booking details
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
                <dt className="text-graphite/55">Passenger</dt>
                <dd className="text-right font-medium text-graphite">
                  {effectiveName.trim() || "—"}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-graphite/55">Tickets</dt>
                <dd className="text-right font-mono text-[13px] font-semibold text-graphite tabular-nums">
                  {draft.ticketCount}{" "}
                  {draft.ticketCount === 1 ? "ticket" : "tickets"}
                </dd>
              </div>
            </dl>

            <Separator className="bg-steel-soft" />

            <div>
              <p className={labelClass}>
                Selected seats ({draft.seatNumbers.length} / {draft.ticketCount})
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
