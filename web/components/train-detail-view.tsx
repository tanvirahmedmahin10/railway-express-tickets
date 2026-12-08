"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import {
  ArrowLeft,
  Calendar,
  CircleAlert,
  Clock,
  Loader2,
  TrainFront,
  Users,
} from "lucide-react"

import { TrainBookingForm } from "@/components/train-booking-form"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  formatScheduleDuration,
  formatTrainFare,
  isOvernightSchedule,
  STATUS_LABELS,
  type PublicTrainRecord,
} from "@/lib/trains"
import { cn } from "@/lib/utils"

type PublicTrainDetailResponse = {
  data?: PublicTrainRecord
  error?: {
    message?: string
  }
}

function buildBackToSearchHref({
  searchFrom,
  searchTo,
  travelDate,
  searchQuery,
}: {
  searchFrom: string
  searchTo: string
  travelDate: string
  searchQuery: string
}) {
  const params = new URLSearchParams()
  if (searchFrom) params.set("from", searchFrom)
  if (searchTo) params.set("to", searchTo)
  if (travelDate) params.set("date", travelDate)
  if (searchQuery) params.set("q", searchQuery)
  params.set("searched", "1")
  return `/search?${params.toString()}`
}

export function TrainDetailView({
  trainId,
  searchFrom = "",
  searchTo = "",
  travelDate = "",
  searchQuery = "",
}: {
  trainId: string
  searchFrom?: string
  searchTo?: string
  travelDate?: string
  searchQuery?: string
}) {
  const backToSearchHref = buildBackToSearchHref({
    searchFrom,
    searchTo,
    travelDate,
    searchQuery,
  })
  const [train, setTrain] = useState<PublicTrainRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadTrain() {
      try {
        const response = await fetch(`/api/v1/trains/${trainId}`, {
          cache: "no-store",
          signal: controller.signal,
        })
        const body = (await response
          .json()
          .catch(() => null)) as PublicTrainDetailResponse | null

        if (controller.signal.aborted) {
          return
        }

        if (!response.ok || !body?.data) {
          setError(body?.error?.message ?? "Could not load train details.")
          return
        }

        setTrain(body.data)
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

    void loadTrain()

    return () => controller.abort()
  }, [trainId])

  if (loading) {
    return (
      <div
        role="status"
        className="flex items-center gap-3 rounded-[10px] border border-steel bg-timetable px-5 py-6 text-[14px] text-graphite/75"
      >
        <Loader2
          aria-hidden="true"
          className="size-4 animate-spin text-signal"
        />
        Loading train details…
      </div>
    )
  }

  if (error || !train) {
    return (
      <div className="space-y-4">
        <Link
          href={backToSearchHref}
          className="inline-flex items-center gap-2 text-[13px] font-medium text-rail hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to train search
        </Link>
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertTitle className="text-[13px] font-semibold">
            Train unavailable
          </AlertTitle>
          <AlertDescription className="text-[12px] leading-relaxed">
            {error ?? "No train found with that id."}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const overnight = isOvernightSchedule(train.departureTime, train.arrivalTime)
  const duration = formatScheduleDuration(
    train.departureTime,
    train.arrivalTime
  )
  const rows = Math.ceil(train.seatCapacity / 4)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backToSearchHref}
          className="inline-flex items-center gap-2 rounded-[4px] text-[13px] font-medium text-rail transition-colors hover:text-rail-deep focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to search results
        </Link>

        {travelDate ? (
          <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-steel bg-timetable px-3 py-1.5 font-mono text-[11px] font-medium text-graphite/75">
            <Calendar aria-hidden="true" className="size-3.5 text-signal" />
            Selected date: {travelDate} (BST)
          </span>
        ) : null}
      </div>

      <Card className="gap-0 overflow-hidden rounded-[10px] bg-timetable py-0 ring-steel">
        <div aria-hidden="true" className="h-[3px] bg-signal" />
        <CardHeader className="border-b border-steel-soft bg-rail px-6 py-5 text-white">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] tracking-[0.14em] text-white/65 uppercase">
                Selected intercity train
              </p>
              <CardTitle className="mt-1 flex flex-wrap items-center gap-2.5 text-[24px] font-semibold tracking-[-0.02em] text-white">
                <TrainFront aria-hidden="true" className="size-5 text-signal" />
                {train.name}
                <span className="font-mono text-[15px] font-medium text-white/75">
                  #{train.code}
                </span>
              </CardTitle>
              <CardDescription className="mt-1 text-[13px] text-white/75">
                {train.origin} → {train.destination} · Single Class (
                {train.seatLayout.pattern})
              </CardDescription>
            </div>

            <Badge
              variant="outline"
              className={cn(
                "font-mono text-[10px] tracking-[0.1em] uppercase",
                train.status === "ACTIVE"
                  ? "border-signal/50 bg-signal/20 text-white"
                  : "border-white/25 bg-white/10 text-white/80"
              )}
            >
              {STATUS_LABELS[train.status]}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 px-6 py-6">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 rounded-[8px] border border-steel-soft bg-concourse/50 px-5 py-5 sm:gap-8">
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

            <div className="flex min-w-[120px] flex-col items-center text-center sm:min-w-[180px]">
              <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-medium text-graphite/75 tabular-nums">
                <Clock aria-hidden="true" className="size-3.5 text-signal" />
                {duration}
              </span>
              <div aria-hidden="true" className="mt-2 flex w-full items-center">
                <span className="size-2.5 shrink-0 rounded-full bg-rail" />
                <span className="h-[2px] flex-1 bg-rail/30" />
                <span className="size-2.5 shrink-0 rounded-full bg-signal" />
              </div>
              <span className="mt-1.5 font-mono text-[10px] tracking-[0.06em] text-signal-deep uppercase">
                {overnight ? "Overnight · +1 day" : "Same-day arrival"}
              </span>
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

          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[8px] border border-steel-soft bg-concourse/35 px-4 py-3.5">
              <dt className="font-mono text-[10px] tracking-[0.1em] text-graphite/50 uppercase">
                Ticket price
              </dt>
              <dd className="mt-1.5 font-mono text-[16px] font-semibold text-graphite tabular-nums">
                {formatTrainFare(train.fareBdt)}
                <span className="ml-1 text-[11px] font-normal text-graphite/55">
                  / seat
                </span>
              </dd>
            </div>

            <div className="rounded-[8px] border border-steel-soft bg-concourse/35 px-4 py-3.5">
              <dt className="font-mono text-[10px] tracking-[0.1em] text-graphite/50 uppercase">
                Seat capacity
              </dt>
              <dd className="mt-1.5 flex items-center gap-2 font-mono text-[16px] font-semibold text-graphite tabular-nums">
                <Users aria-hidden="true" className="size-4 text-signal" />
                {train.seatCapacity} seats
              </dd>
            </div>

            <div className="rounded-[8px] border border-steel-soft bg-concourse/35 px-4 py-3.5">
              <dt className="font-mono text-[10px] tracking-[0.1em] text-graphite/50 uppercase">
                Coach layout
              </dt>
              <dd className="mt-1.5 text-[15px] font-semibold text-graphite">
                {train.seatLayout.pattern} · {rows} rows (4 per row)
              </dd>
            </div>

            <div className="rounded-[8px] border border-steel-soft bg-concourse/35 px-4 py-3.5">
              <dt className="font-mono text-[10px] tracking-[0.1em] text-graphite/50 uppercase">
                Seat class
              </dt>
              <dd className="mt-1.5 text-[15px] font-semibold text-graphite">
                Single flat class
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <TrainBookingForm train={train} initialTravelDate={travelDate} />
    </div>
  )
}
