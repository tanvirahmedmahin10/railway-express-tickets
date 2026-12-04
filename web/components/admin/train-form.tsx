"use client"

import { type FormEvent, useState } from "react"
import {
  CheckCircle2,
  CircleAlert,
  RotateCcw,
  Save,
  Train,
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
import { cn } from "@/lib/utils"

type TrainStatus = "ACTIVE" | "INACTIVE"

type TrainDraft = {
  name: string
  code: string
  seatCapacity: string
  status: TrainStatus
}

type FieldKey = "name" | "code" | "seatCapacity"
type FieldErrors = Partial<Record<FieldKey, string>>

type TrainPayload = {
  name: string
  code: string
  seatCapacity: number
  status: TrainStatus
  seatLayout: {
    pattern: "2+2"
    columnsPerRow: 4
    aisleAfterColumn: 2
  }
}

const SEAT_LAYOUT = {
  pattern: "2+2",
  columnsPerRow: 4,
  aisleAfterColumn: 2,
} as const

const STATUS_OPTIONS = [
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
] as const

const EMPTY_DRAFT: TrainDraft = {
  name: "",
  code: "",
  seatCapacity: "",
  status: "ACTIVE",
}

const labelClass =
  "font-mono text-[10px] font-medium tracking-[0.12em] text-graphite/65 uppercase"

const helperClass = "mt-1.5 text-[11px] leading-relaxed text-graphite/45"

const inputClass =
  "h-11 w-full rounded-[4px] border-steel bg-timetable px-3.5 text-[15px] text-graphite placeholder:text-graphite/35 focus-visible:border-signal focus-visible:ring-2 focus-visible:ring-signal/20 aria-invalid:border-destructive aria-invalid:ring-destructive/15 dark:bg-timetable"

const triggerClass =
  "h-11 w-full rounded-[4px] border-steel bg-timetable px-3.5 text-[15px] text-graphite data-[size=default]:h-11 focus-visible:border-signal focus-visible:ring-2 focus-visible:ring-signal/20 dark:bg-timetable"

const cardClass = "gap-0 rounded-[10px] bg-timetable py-0 ring-steel"

function validate(draft: TrainDraft): FieldErrors {
  const errors: FieldErrors = {}
  const name = draft.name.trim()
  const code = draft.code.trim().toUpperCase()
  const capacity = Number(draft.seatCapacity)

  if (name.length < 2 || name.length > 80) {
    errors.name = "Enter a train name between 2 and 80 characters."
  }

  if (!/^[A-Z0-9-]{2,20}$/.test(code)) {
    errors.code = "Use 2–20 uppercase letters, digits, or hyphens."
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

function toPayload(draft: TrainDraft): TrainPayload {
  return {
    name: draft.name.trim(),
    code: draft.code.trim().toUpperCase(),
    seatCapacity: Number(draft.seatCapacity),
    status: draft.status,
    seatLayout: SEAT_LAYOUT,
  }
}

export function TrainForm() {
  const [draft, setDraft] = useState<TrainDraft>(EMPTY_DRAFT)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [payload, setPayload] = useState<TrainPayload | null>(null)

  const capacity = Number(draft.seatCapacity)
  const rows =
    Number.isInteger(capacity) && capacity > 0 ? Math.ceil(capacity / 4) : null

  function update<K extends keyof TrainDraft>(key: K, value: TrainDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
    setPayload(null)

    if (key === "name" || key === "code" || key === "seatCapacity") {
      setErrors((current) => ({ ...current, [key]: undefined }))
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors = validate(draft)
    setErrors(nextErrors)
    setPayload(null)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    // The save endpoint is intentionally not wired yet. When it is ready,
    // POST this payload to /api/admin/trains from here.
    setPayload(toPayload(draft))
  }

  function reset() {
    setDraft(EMPTY_DRAFT)
    setErrors({})
    setPayload(null)
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <Card className={cardClass}>
        <CardHeader className="border-b border-steel-soft px-6 py-5">
          <CardTitle className="text-[19px] font-semibold tracking-[-0.02em] text-graphite">
            Train details
          </CardTitle>
          <CardDescription className="text-[13px] leading-relaxed text-graphite/60">
            Fields match the documented train master data. Seat layout is fixed
            at 2+2 for this MVP.
          </CardDescription>
        </CardHeader>

        <CardContent className="px-6 py-6">
          {payload ? (
            <Alert className="mb-6 border-signal/25 bg-signal-soft text-graphite">
              <CheckCircle2 className="text-signal" aria-hidden="true" />
              <AlertTitle className="text-[13px] font-semibold text-graphite">
                Form is ready — not saved yet
              </AlertTitle>
              <AlertDescription className="text-[12px] leading-relaxed text-graphite/70">
                {payload.name} ({payload.code}) · {payload.seatCapacity} seats ·{" "}
                {payload.status === "ACTIVE" ? "Active" : "Inactive"} · 2+2
                layout. The database endpoint is not connected, so this preview
                only confirms the captured values.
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
                    1–100 seats, single class. {rows ? `${rows} rows at 4 per row.` : ""}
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
                className="h-11 gap-2 rounded-[4px] px-5 text-[14px] font-semibold"
              >
                <Save aria-hidden="true" className="size-4" />
                Save train
              </Button>
              <Button
                type="button"
                variant="rail-outline"
                onClick={reset}
                className="h-11 gap-2 rounded-[4px] px-4 text-[14px] font-semibold"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                Reset
              </Button>
              <p className="text-[11px] leading-relaxed text-graphite/45 sm:ml-auto sm:max-w-[24ch] sm:text-right">
                Submitting only validates. No database call is made yet.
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
              This page stops at validation. Wire the form payload to{" "}
              <span className="font-mono text-[11px] text-graphite/70">
                POST /api/admin/trains
              </span>{" "}
              when the endpoint is ready.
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
