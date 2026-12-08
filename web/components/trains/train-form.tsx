"use client"

import { type FormEvent, useState } from "react"
import {
  CheckCircle2,
  CircleAlert,
  Loader2,
  RotateCcw,
  Save,
  Train,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import {
  formatTrainFare,
  formatTrainRoute,
  formatTrainSchedule,
  isOvernightSchedule,
  STATUS_LABELS,
  TRAIN_STATION_SUGGESTIONS,
  trainCreatorLabel,
  type TrainInput,
  type TrainRecord,
  type TrainStatus,
} from "@/lib/trains"
import { cn } from "@/lib/utils"

type TrainDraft = {
  name: string
  code: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  fareBdt: string
  seatCapacity: string
  status: TrainStatus
}

type FieldKey =
  | "name"
  | "code"
  | "origin"
  | "destination"
  | "departureTime"
  | "arrivalTime"
  | "fareBdt"
  | "seatCapacity"
type FieldErrors = Partial<Record<FieldKey, string>>

const STATUS_OPTIONS = [
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
] as const

const EMPTY_DRAFT: TrainDraft = {
  name: "",
  code: "",
  origin: "",
  destination: "",
  departureTime: "",
  arrivalTime: "",
  fareBdt: "",
  seatCapacity: "",
  status: "ACTIVE",
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

const labelClass =
  "font-mono text-[10px] font-medium tracking-[0.12em] text-graphite/65 uppercase"

const helperClass = "mt-1.5 text-[11px] leading-relaxed text-graphite/45"

const inputClass =
  "h-11 w-full rounded-[4px] border-steel bg-timetable px-3.5 text-[15px] text-graphite placeholder:text-graphite/35 focus-visible:border-signal focus-visible:ring-2 focus-visible:ring-signal/20 aria-invalid:border-destructive aria-invalid:ring-destructive/15 dark:bg-timetable"

const triggerClass =
  "h-11 w-full rounded-[4px] border-steel bg-timetable px-3.5 text-[15px] text-graphite data-[size=default]:h-11 focus-visible:border-signal focus-visible:ring-2 focus-visible:ring-signal/20 dark:bg-timetable"

const cardClass = "gap-0 rounded-[10px] bg-timetable py-0 ring-steel"

function toDraft(train: TrainRecord | null | undefined): TrainDraft {
  if (!train) {
    return EMPTY_DRAFT
  }

  return {
    name: train.name,
    code: train.code,
    origin: train.origin ?? "",
    destination: train.destination ?? "",
    departureTime: train.departureTime ?? "",
    arrivalTime: train.arrivalTime ?? "",
    fareBdt: train.fareBdt ? String(train.fareBdt) : "",
    seatCapacity: String(train.seatCapacity),
    status: train.status,
  }
}

function validate(draft: TrainDraft): FieldErrors {
  const errors: FieldErrors = {}
  const name = draft.name.trim()
  const code = draft.code.trim().toUpperCase()
  const origin = draft.origin.trim()
  const destination = draft.destination.trim()
  const departureTime = draft.departureTime.trim()
  const arrivalTime = draft.arrivalTime.trim()
  const fareBdt = Number(draft.fareBdt)
  const capacity = Number(draft.seatCapacity)

  if (name.length < 2 || name.length > 80) {
    errors.name = "Enter a train name between 2 and 80 characters."
  }

  if (!/^[A-Z0-9-]{2,20}$/.test(code)) {
    errors.code = "Use 2–20 uppercase letters, digits, or hyphens."
  }

  if (origin.length < 2 || origin.length > 80) {
    errors.origin = "Enter an origin station between 2 and 80 characters."
  }

  if (destination.length < 2 || destination.length > 80) {
    errors.destination =
      "Enter a destination station between 2 and 80 characters."
  } else if (origin && origin.toLowerCase() === destination.toLowerCase()) {
    errors.destination = "Destination must be different from origin."
  }

  if (!TIME_PATTERN.test(departureTime)) {
    errors.departureTime = "Select a valid departure time."
  }

  if (!TIME_PATTERN.test(arrivalTime)) {
    errors.arrivalTime = "Select a valid arrival time."
  } else if (departureTime && departureTime === arrivalTime) {
    errors.arrivalTime = "Arrival time must be different from departure time."
  }

  if (
    draft.fareBdt.trim() === "" ||
    !Number.isInteger(fareBdt) ||
    fareBdt < 1
  ) {
    errors.fareBdt = "Enter a whole number ticket price in BDT (at least 1)."
  }

  if (
    draft.seatCapacity.trim() === "" ||
    !Number.isInteger(capacity) ||
    capacity < 1 ||
    capacity > 100
  ) {
    errors.seatCapacity = "Enter a whole number from 1 to 100."
  }

  return errors
}

function toPayload(draft: TrainDraft): TrainInput {
  return {
    name: draft.name.trim(),
    code: draft.code.trim().toUpperCase(),
    origin: draft.origin.trim(),
    destination: draft.destination.trim(),
    departureTime: draft.departureTime.trim(),
    arrivalTime: draft.arrivalTime.trim(),
    fareBdt: Number(draft.fareBdt),
    seatCapacity: Number(draft.seatCapacity),
    status: draft.status,
  }
}

function serverErrorMessage(status: number, message?: string) {
  if (status === 401) {
    return "Your session expired. Sign in again to continue."
  }

  if (status === 403) {
    return "You do not have permission to manage this train."
  }

  if (status === 409) {
    return message ?? "A train with that code already exists."
  }

  return message ?? "Could not save the train. Try again."
}

type TrainApiResponse = {
  data?: TrainRecord
  error?: { message?: string }
}

export function TrainForm({
  train = null,
  onSaved,
  onCancelEdit,
}: {
  train?: TrainRecord | null
  onSaved?: (train: TrainRecord) => void
  onCancelEdit?: () => void
}) {
  const [draft, setDraft] = useState<TrainDraft>(() => toDraft(train))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [saved, setSaved] = useState<TrainRecord | null>(null)
  const [savedMode, setSavedMode] = useState<"create" | "update" | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const isEditing = Boolean(train)

  // React's "adjust state when a prop changes" pattern: sync the draft when
  // the parent selects a different train, without an effect-driven render.
  const trainId = train?.id ?? null
  const [syncedTrainId, setSyncedTrainId] = useState<string | null>(trainId)

  if (trainId !== syncedTrainId) {
    setSyncedTrainId(trainId)
    setDraft(toDraft(train))
    setErrors({})
    setError(null)

    if (train) {
      setSaved(null)
      setSavedMode(null)
    }
  }

  const capacity = Number(draft.seatCapacity)
  const rows =
    Number.isInteger(capacity) && capacity > 0 ? Math.ceil(capacity / 4) : null
  const overnight = isOvernightSchedule(draft.departureTime, draft.arrivalTime)

  function update<K extends keyof TrainDraft>(key: K, value: TrainDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
    setSaved(null)
    setSavedMode(null)
    setError(null)

    if (key !== "status") {
      setErrors((current) => ({
        ...current,
        [key]: undefined,
        ...(key === "origin" ? { destination: undefined } : {}),
        ...(key === "departureTime" ? { arrivalTime: undefined } : {}),
      }))
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors = validate(draft)
    setErrors(nextErrors)
    setError(null)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setSaving(true)

    try {
      const response = await fetch(
        train
          ? `/api/v1/admin/trains/${train.id}`
          : "/api/v1/admin/trains",
        {
          method: train ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(toPayload(draft)),
        }
      )
      const body = (await response
        .json()
        .catch(() => null)) as TrainApiResponse | null

      if (!response.ok || !body?.data) {
        setError(serverErrorMessage(response.status, body?.error?.message))
        return
      }

      const savedTrain = body.data

      setSaved(savedTrain)
      setSavedMode(train ? "update" : "create")
      setDraft(train ? toDraft(savedTrain) : EMPTY_DRAFT)
      onSaved?.(savedTrain)
    } catch {
      setError(
        "Could not reach the server. Check your connection and try again."
      )
    } finally {
      setSaving(false)
    }
  }

  function reset() {
    setDraft(toDraft(train))
    setErrors({})
    setSaved(null)
    setSavedMode(null)
    setError(null)
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <Card id="train-form-card" className={cardClass}>
        <CardHeader className="border-b border-steel-soft px-6 py-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[19px] font-semibold tracking-[-0.02em] text-graphite">
                {isEditing ? "Edit train" : "New train"}
              </CardTitle>
              <CardDescription className="mt-1 text-[13px] leading-relaxed text-graphite/60">
                {isEditing
                  ? `Updating ${train?.name} (${train?.code}).`
                  : "Enter the fleet details below. Seat layout is fixed at 2+2 for this MVP."}
              </CardDescription>
            </div>
            {isEditing && onCancelEdit ? (
              <Button
                type="button"
                variant="ghost"
                onClick={onCancelEdit}
                className="h-8 gap-1.5 rounded-[4px] px-2.5 text-[12px] text-graphite/60"
              >
                <X aria-hidden="true" className="size-3.5" />
                Cancel edit
              </Button>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="px-6 py-6">
          {error ? (
            <Alert variant="destructive" className="mb-6">
              <CircleAlert aria-hidden="true" />
              <AlertTitle className="text-[13px] font-semibold">
                Could not save the train
              </AlertTitle>
              <AlertDescription className="text-[12px] leading-relaxed">
                {error}
              </AlertDescription>
            </Alert>
          ) : null}

          {saved ? (
            <Alert className="mb-6 border-signal/25 bg-signal-soft text-graphite">
              <CheckCircle2 className="text-signal" aria-hidden="true" />
              <AlertTitle className="text-[13px] font-semibold text-graphite">
                {savedMode === "update" ? "Train updated" : "Train saved"}
              </AlertTitle>
              <AlertDescription className="text-[12px] leading-relaxed text-graphite/70">
                {saved.name} ({saved.code}) ·{" "}
                {formatTrainRoute(saved.origin, saved.destination)} ·{" "}
                {formatTrainSchedule(saved.departureTime, saved.arrivalTime)}{" "}
                BST · {formatTrainFare(saved.fareBdt)} · {saved.seatCapacity}{" "}
                seats · {STATUS_LABELS[saved.status]}. Created by{" "}
                {trainCreatorLabel(saved.createdBy)} ({saved.createdBy.role}).
              </AlertDescription>
            </Alert>
          ) : null}

          <form noValidate onSubmit={onSubmit} className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="train-name" className={labelClass}>
                  Train name
                </Label>
                <Input
                  id="train-name"
                  name="name"
                  value={draft.name}
                  onChange={(event) => update("name", event.target.value)}
                  maxLength={80}
                  autoComplete="off"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "train-name-error" : undefined}
                  placeholder="e.g. Suborna Express"
                  className={cn(inputClass, "mt-2")}
                />
                {errors.name ? (
                  <p
                    id="train-name-error"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive"
                  >
                    <CircleAlert
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                    {errors.name}
                  </p>
                ) : (
                  <p className={helperClass}>2–80 characters, as printed.</p>
                )}
              </div>

              <div>
                <Label htmlFor="train-code" className={labelClass}>
                  Train code / number
                </Label>
                <Input
                  id="train-code"
                  name="code"
                  value={draft.code}
                  onChange={(event) =>
                    update("code", event.target.value.toUpperCase())
                  }
                  maxLength={20}
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={Boolean(errors.code)}
                  aria-describedby={errors.code ? "train-code-error" : undefined}
                  placeholder="e.g. 701"
                  className={cn(inputClass, "mt-2 font-mono tracking-[0.06em]")}
                />
                {errors.code ? (
                  <p
                    id="train-code-error"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive"
                  >
                    <CircleAlert
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                    {errors.code}
                  </p>
                ) : (
                  <p className={helperClass}>
                    Uppercase letters, digits, or hyphens. Must be unique.
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="train-origin" className={labelClass}>
                  Origin
                </Label>
                <Input
                  id="train-origin"
                  name="origin"
                  list="train-station-options"
                  value={draft.origin}
                  onChange={(event) => update("origin", event.target.value)}
                  maxLength={80}
                  autoComplete="off"
                  aria-invalid={Boolean(errors.origin)}
                  aria-describedby={
                    errors.origin ? "train-origin-error" : undefined
                  }
                  placeholder="e.g. Dhaka"
                  className={cn(inputClass, "mt-2")}
                />
                {errors.origin ? (
                  <p
                    id="train-origin-error"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive"
                  >
                    <CircleAlert
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                    {errors.origin}
                  </p>
                ) : (
                  <p className={helperClass}>Starting station name.</p>
                )}
              </div>

              <div>
                <Label htmlFor="train-destination" className={labelClass}>
                  Destination
                </Label>
                <Input
                  id="train-destination"
                  name="destination"
                  list="train-station-options"
                  value={draft.destination}
                  onChange={(event) =>
                    update("destination", event.target.value)
                  }
                  maxLength={80}
                  autoComplete="off"
                  aria-invalid={Boolean(errors.destination)}
                  aria-describedby={
                    errors.destination ? "train-destination-error" : undefined
                  }
                  placeholder="e.g. Chattogram"
                  className={cn(inputClass, "mt-2")}
                />
                {errors.destination ? (
                  <p
                    id="train-destination-error"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive"
                  >
                    <CircleAlert
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                    {errors.destination}
                  </p>
                ) : (
                  <p className={helperClass}>
                    Final station name. Must differ from origin.
                  </p>
                )}
              </div>

              <datalist id="train-station-options">
                {TRAIN_STATION_SUGGESTIONS.map((station) => (
                  <option key={station} value={station} />
                ))}
              </datalist>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="train-departure-time" className={labelClass}>
                  Departure time (BST)
                </Label>
                <Input
                  id="train-departure-time"
                  name="departureTime"
                  type="time"
                  value={draft.departureTime}
                  onChange={(event) =>
                    update("departureTime", event.target.value)
                  }
                  aria-invalid={Boolean(errors.departureTime)}
                  aria-describedby={
                    errors.departureTime
                      ? "train-departure-time-error"
                      : undefined
                  }
                  className={cn(inputClass, "mt-2 font-mono [color-scheme:light]")}
                />
                {errors.departureTime ? (
                  <p
                    id="train-departure-time-error"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive"
                  >
                    <CircleAlert
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                    {errors.departureTime}
                  </p>
                ) : (
                  <p className={helperClass}>
                    Asia/Dhaka local departure time (24-hour).
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="train-arrival-time" className={labelClass}>
                  Arrival time (BST)
                </Label>
                <Input
                  id="train-arrival-time"
                  name="arrivalTime"
                  type="time"
                  value={draft.arrivalTime}
                  onChange={(event) =>
                    update("arrivalTime", event.target.value)
                  }
                  aria-invalid={Boolean(errors.arrivalTime)}
                  aria-describedby={
                    errors.arrivalTime ? "train-arrival-time-error" : undefined
                  }
                  className={cn(inputClass, "mt-2 font-mono [color-scheme:light]")}
                />
                {errors.arrivalTime ? (
                  <p
                    id="train-arrival-time-error"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive"
                  >
                    <CircleAlert
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                    {errors.arrivalTime}
                  </p>
                ) : (
                  <p className={helperClass}>
                    {overnight
                      ? "Overnight arrival (+1 day in Asia/Dhaka)."
                      : "Asia/Dhaka local arrival time (24-hour)."}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <div>
                <Label htmlFor="train-fare-bdt" className={labelClass}>
                  Ticket price (BDT)
                </Label>
                <Input
                  id="train-fare-bdt"
                  name="fareBdt"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  value={draft.fareBdt}
                  onChange={(event) => update("fareBdt", event.target.value)}
                  aria-invalid={Boolean(errors.fareBdt)}
                  aria-describedby={
                    errors.fareBdt ? "train-fare-bdt-error" : undefined
                  }
                  placeholder="e.g. 650"
                  className={cn(inputClass, "mt-2 font-mono")}
                />
                {errors.fareBdt ? (
                  <p
                    id="train-fare-bdt-error"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive"
                  >
                    <CircleAlert
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                    {errors.fareBdt}
                  </p>
                ) : (
                  <p className={helperClass}>Whole-taka fare per seat.</p>
                )}
              </div>

              <div>
                <Label htmlFor="seat-capacity" className={labelClass}>
                  Seat capacity
                </Label>
                <Input
                  id="seat-capacity"
                  name="seatCapacity"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100}
                  step={1}
                  value={draft.seatCapacity}
                  onChange={(event) =>
                    update("seatCapacity", event.target.value)
                  }
                  aria-invalid={Boolean(errors.seatCapacity)}
                  aria-describedby={
                    errors.seatCapacity ? "seat-capacity-error" : undefined
                  }
                  placeholder="e.g. 64"
                  className={cn(inputClass, "mt-2")}
                />
                {errors.seatCapacity ? (
                  <p
                    id="seat-capacity-error"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] text-destructive"
                  >
                    <CircleAlert
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                    {errors.seatCapacity}
                  </p>
                ) : (
                  <p className={helperClass}>
                    1–100 seats, single class.{" "}
                    {rows ? `${rows} rows at 4 per row.` : ""}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="train-status" className={labelClass}>
                  Status
                </Label>
                <Select
                  items={STATUS_OPTIONS}
                  value={draft.status}
                  onValueChange={(value) => {
                    if (value) {
                      update("status", value)
                    }
                  }}
                >
                  <SelectTrigger
                    id="train-status"
                    className={cn(triggerClass, "mt-2")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-steel bg-timetable">
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                  </SelectContent>
                </Select>
                <p className={helperClass}>
                  Inactive trains stay readable but cannot be used for new
                  trips.
                </p>
              </div>
            </div>

            <Separator className="bg-steel-soft" />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                type="submit"
                variant="rail"
                disabled={saving}
                className="h-11 gap-2 rounded-[4px] px-5 text-[14px] font-semibold"
              >
                {saving ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : (
                  <Save aria-hidden="true" className="size-4" />
                )}
                {saving
                  ? "Saving…"
                  : isEditing
                    ? "Save changes"
                    : "Save train"}
              </Button>
              <Button
                type="button"
                variant="rail-outline"
                onClick={reset}
                disabled={saving}
                className="h-11 gap-2 rounded-[4px] px-4 text-[14px] font-semibold"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                {isEditing ? "Discard changes" : "Reset"}
              </Button>
              <p className="text-[11px] leading-relaxed text-graphite/45 sm:ml-auto sm:max-w-[30ch] sm:text-right">
                {isEditing
                  ? "Only the creator and admins can change this train."
                  : "Your account is stored as the creator of this train."}
              </p>
            </div>
          </form>
        </CardContent>
      </Card>

      <aside className="space-y-5">
        <Card className={cardClass}>
          <CardHeader className="px-5 py-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle className="text-[16px] font-semibold tracking-[-0.01em] text-graphite">
                  Seat layout
                </CardTitle>
                <CardDescription className="mt-1 text-[12px] leading-relaxed text-graphite/55">
                  Fixed for every train in this build.
                </CardDescription>
              </div>
              <Badge
                variant="outline"
                className="shrink-0 border-signal/25 bg-signal-soft font-mono text-[9px] tracking-[0.1em] text-signal uppercase"
              >
                2+2
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="rounded-[6px] border border-steel-soft bg-concourse/60 px-3 py-4">
              <div className="flex items-center justify-center gap-1.5">
                <Seat number={1} />
                <Seat number={2} />
                <span
                  aria-hidden="true"
                  className="h-7 w-4 border-l border-dashed border-steel"
                />
                <Seat number={3} />
                <Seat number={4} />
              </div>
              <div className="mt-2.5 flex items-center justify-center gap-5 font-mono text-[8px] tracking-[0.12em] text-graphite/35 uppercase">
                <span>Window</span>
                <span>Aisle</span>
                <span>Window</span>
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-steel-soft pt-4">
              <div>
                <dt className="font-mono text-[9px] tracking-[0.1em] text-graphite/40 uppercase">
                  Columns
                </dt>
                <dd className="mt-1 text-[13px] font-semibold text-graphite">
                  4 per row
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9px] tracking-[0.1em] text-graphite/40 uppercase">
                  Aisle after
                </dt>
                <dd className="mt-1 text-[13px] font-semibold text-graphite">
                  Seat 2
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9px] tracking-[0.1em] text-graphite/40 uppercase">
                  Rows
                </dt>
                <dd className="mt-1 text-[13px] font-semibold text-graphite">
                  {rows ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9px] tracking-[0.1em] text-graphite/40 uppercase">
                  Max seats
                </dt>
                <dd className="mt-1 text-[13px] font-semibold text-graphite">
                  100
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card className={cardClass}>
          <CardHeader className="px-5 py-5">
            <CardTitle className="flex items-center gap-2 text-[16px] font-semibold tracking-[-0.01em] text-graphite">
              <Train
                aria-hidden="true"
                className="size-4 text-signal"
                strokeWidth={1.8}
              />
              Good to know
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 px-5 pb-5">
            <Note>
              Changing a train later never mutates trips that already reference
              it; each trip keeps its own snapshot.
            </Note>
            <Note>
              Marking a train inactive affects new trip creation only. Existing
              bookings remain valid.
            </Note>
            <Note>
              Operators only see and manage trains they created. Admins see the
              whole fleet and can edit or delete any train.
            </Note>
          </CardContent>
        </Card>
      </aside>
    </div>
  )
}

function Seat({ number }: { number: number }) {
  return (
    <span className="flex size-7 items-center justify-center rounded-[3px] border border-steel bg-timetable font-mono text-[10px] text-graphite/70">
      {number}
    </span>
  )
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex gap-2 text-[12px] leading-relaxed text-graphite/60">
      <span
        aria-hidden="true"
        className="mt-[7px] size-1 shrink-0 rounded-full bg-signal"
      />
      <span className="min-w-0">{children}</span>
    </p>
  )
}
