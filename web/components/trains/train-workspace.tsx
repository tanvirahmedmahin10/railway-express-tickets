"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import {
  CheckCircle2,
  CircleAlert,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Ticket,
  Trash2,
  Train as TrainIcon,
} from "lucide-react"

import { TrainForm } from "@/components/trains/train-form"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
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
  formatTrainFare,
  formatTrainRoute,
  formatTrainSchedule,
  formatTrainTimestamp,
  STATUS_LABELS,
  trainCreatorLabel,
  type TrainRecord,
  type TrainStatus,
} from "@/lib/trains"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 100

const cardClass = "gap-0 rounded-[10px] bg-timetable py-0 ring-steel"

const headClass =
  "px-4 py-3 font-mono text-[9px] font-medium tracking-[0.12em] text-graphite/50 uppercase"

type TrainsApiResponse = {
  data?: TrainRecord[]
  error?: { message?: string }
}

type DeleteApiResponse = {
  data?: { id: string }
  error?: { message?: string }
}

type Notice = {
  title: string
  message: string
}

export function TrainWorkspace({
  scope,
  createdCode = null,
}: {
  scope: "admin" | "operator"
  createdCode?: string | null
}) {
  const [trains, setTrains] = useState<TrainRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(() =>
    createdCode
      ? {
          title: "Train created",
          message:
            scope === "operator"
              ? `Train ${createdCode} was added to your trains.`
              : `Train ${createdCode} was added to the fleet.`,
        }
      : null
  )
  const [editing, setEditing] = useState<TrainRecord | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [deleteTarget, setDeleteTarget] = useState<TrainRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

  const basePath = scope === "operator" ? "/operator/trains" : "/admin/trains"

  useEffect(() => {
    const controller = new AbortController()

    async function loadTrains() {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(
          `/api/v1/admin/trains?page=1&limit=${PAGE_SIZE}`,
          { cache: "no-store", signal: controller.signal }
        )
        const body = (await response
          .json()
          .catch(() => null)) as TrainsApiResponse | null

        if (controller.signal.aborted) {
          return
        }

        if (!response.ok) {
          setTrains([])
          setError(
            response.status === 401
              ? "Sign in again to load your trains."
              : (body?.error?.message ?? "Could not load trains.")
          )
          return
        }

        setTrains(body?.data ?? [])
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

    void loadTrains()

    return () => controller.abort()
  }, [reloadToken])

  // When a row enters edit mode, bring the shared form into view.
  useEffect(() => {
    if (!editing) {
      return
    }

    document
      .getElementById("train-edit-panel")
      ?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [editing])

  function refresh() {
    setNotice(null)
    setError(null)
    setReloadToken((token) => token + 1)
  }

  function handleSaved(saved: TrainRecord) {
    setEditing(null)
    setNotice({
      title: "Train updated",
      message: `${saved.name} (${saved.code}) was updated.`,
    })
    setReloadToken((token) => token + 1)
  }

  function startEdit(train: TrainRecord) {
    setEditing(train)
    setNotice(null)
    setError(null)
  }

  async function handleDelete(train: TrainRecord) {
    setDeleting(true)
    setError(null)
    setNotice(null)

    try {
      const response = await fetch(`/api/v1/admin/trains/${train.id}`, {
        method: "DELETE",
      })
      const body = (await response
        .json()
        .catch(() => null)) as DeleteApiResponse | null

      if (!response.ok) {
        setError(body?.error?.message ?? "Could not delete the train.")
        return
      }

      setDeleteTarget(null)
      setNotice({
        title: "Train deleted",
        message: `${train.name} (${train.code}) was removed from the list.`,
      })

      if (editing?.id === train.id) {
        setEditing(null)
      }

      setReloadToken((token) => token + 1)
    } catch {
      setError("Could not reach the server. Try again.")
    } finally {
      setDeleting(false)
    }
  }

  const emptyCopy =
    scope === "operator"
      ? "You have not created any trains yet. Add the first one to start building your fleet."
      : "No trains have been added yet. Add the first fleet record to get started."

  return (
    <div className="space-y-6">
      {editing ? (
        <div id="train-edit-panel">
          <TrainForm
            train={editing}
            onSaved={handleSaved}
            onCancelEdit={() => setEditing(null)}
          />
        </div>
      ) : null}

      <Card className={cardClass}>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-steel-soft px-6 py-5">
          <div>
            <CardTitle className="text-[19px] font-semibold tracking-[-0.02em] text-graphite">
              {scope === "operator" ? "Your trains" : "Fleet"}
            </CardTitle>
            <CardDescription className="mt-1 text-[13px] leading-relaxed text-graphite/60">
              {scope === "operator"
                ? "Only the trains your account created are listed here."
                : "Every train in the fleet, including who created it."}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2.5">
            <p className="font-mono text-[10px] font-medium tracking-[0.1em] text-graphite/45 uppercase">
              {loading
                ? "Loading"
                : `${trains.length} ${trains.length === 1 ? "train" : "trains"}`}
            </p>
            <Button
              type="button"
              variant="rail-outline"
              size="icon"
              onClick={refresh}
              disabled={loading}
              aria-label="Refresh train list"
              className="size-9 rounded-[4px]"
            >
              <RefreshCw
                aria-hidden="true"
                className={cn("size-4", loading && "animate-spin")}
              />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 px-6 py-5">
          {error ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <AlertTitle className="text-[13px] font-semibold">
                Train list unavailable
              </AlertTitle>
              <AlertDescription className="text-[12px] leading-relaxed">
                {error}
              </AlertDescription>
            </Alert>
          ) : null}

          {notice ? (
            <Alert className="border-signal/25 bg-signal-soft text-graphite">
              <CheckCircle2 className="text-signal" aria-hidden="true" />
              <AlertTitle className="text-[13px] font-semibold text-graphite">
                {notice.title}
              </AlertTitle>
              <AlertDescription className="text-[12px] leading-relaxed text-graphite/70">
                {notice.message}
              </AlertDescription>
            </Alert>
          ) : null}

          {loading && trains.length === 0 ? (
            <ListSkeleton />
          ) : trains.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-steel bg-concourse/40 p-10 text-center">
              <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-timetable text-graphite/45">
                <TrainIcon
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={1.8}
                />
              </span>
              <p className="mt-4 text-[14px] font-semibold text-graphite">
                No trains yet
              </p>
              <p className="mx-auto mt-1.5 max-w-[46ch] text-[12px] leading-relaxed text-graphite/55">
                {emptyCopy}
              </p>
              <Link
                href={`${basePath}/new`}
                className={cn(
                  buttonVariants({ variant: "rail" }),
                  "mt-4 h-9 gap-1.5 rounded-[4px] px-3.5 text-[12px] font-semibold"
                )}
              >
                <Plus aria-hidden="true" className="size-3.5" />
                New train
              </Link>
            </div>
          ) : (
            <>
              <div className="hidden overflow-hidden rounded-[8px] border border-steel-soft lg:block">
                <Table>
                  <TableHeader>
                    <TableRow className="border-steel bg-concourse/60 hover:bg-concourse/60">
                      <TableHead className={cn(headClass, "pl-4")}>Train</TableHead>
                      <TableHead className={headClass}>Route</TableHead>
                      <TableHead className={headClass}>Schedule (BST)</TableHead>
                      <TableHead className={headClass}>Fare</TableHead>
                      <TableHead className={headClass}>Seats</TableHead>
                      <TableHead className={headClass}>Status</TableHead>
                      <TableHead className={headClass}>Created by</TableHead>
                      <TableHead className={headClass}>Updated</TableHead>
                      <TableHead className={cn(headClass, "text-right")}>
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {trains.map((train) => (
                      <TableRow
                        key={train.id}
                        className="border-steel-soft hover:bg-concourse/40"
                      >
                        <TableCell className="px-4 py-3.5 whitespace-normal">
                          <p className="text-[13px] font-semibold text-graphite">
                            {train.name}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] tracking-[0.06em] text-graphite/50">
                            {train.code}
                          </p>
                        </TableCell>
                        <TableCell className="px-4 py-3.5 text-[12px] text-graphite/80 whitespace-normal">
                          {formatTrainRoute(train.origin, train.destination)}
                        </TableCell>
                        <TableCell className="px-4 py-3.5 font-mono text-[12px] text-graphite/75">
                          {formatTrainSchedule(
                            train.departureTime,
                            train.arrivalTime
                          )}
                        </TableCell>
                        <TableCell className="px-4 py-3.5 font-mono text-[12px] font-medium text-graphite">
                          {formatTrainFare(train.fareBdt)}
                        </TableCell>
                        <TableCell className="px-4 py-3.5 font-mono text-[12px] text-graphite/70">
                          {train.seatCapacity}
                        </TableCell>
                        <TableCell className="px-4 py-3.5">
                          <StatusBadge status={train.status} />
                        </TableCell>
                        <TableCell className="px-4 py-3.5 whitespace-normal">
                          <p className="text-[12px] text-graphite/75">
                            {trainCreatorLabel(train.createdBy)}
                          </p>
                          <p className="mt-0.5 text-[11px] text-graphite/45">
                            {train.createdBy.email}
                          </p>
                        </TableCell>
                        <TableCell className="px-4 py-3.5 font-mono text-[11px] text-graphite/50">
                          {formatTrainTimestamp(train.updatedAt)}
                        </TableCell>
                        <TableCell className="px-4 py-3.5">
                          <div className="flex justify-end gap-1.5">
                            <Link
                              href={`/tickets?trainId=${train.id}`}
                              className={cn(
                                buttonVariants({
                                  variant: "rail-outline",
                                  size: "sm",
                                }),
                                "h-8 gap-1.5 rounded-[4px] px-2.5 text-[12px]"
                              )}
                            >
                              <Ticket aria-hidden="true" className="size-3.5" />
                              Tickets
                            </Link>
                            <Button
                              type="button"
                              variant="rail-outline"
                              size="sm"
                              onClick={() => startEdit(train)}
                              className="h-8 gap-1.5 rounded-[4px] px-2.5 text-[12px]"
                            >
                              <Pencil aria-hidden="true" className="size-3.5" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => setDeleteTarget(train)}
                              className="h-8 gap-1.5 rounded-[4px] px-2.5 text-[12px]"
                            >
                              <Trash2 aria-hidden="true" className="size-3.5" />
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="divide-y divide-steel-soft rounded-[8px] border border-steel-soft lg:hidden">
                {trains.map((train) => (
                  <div key={train.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-graphite">
                          {train.name}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] tracking-[0.06em] text-graphite/50">
                          {train.code}
                        </p>
                      </div>
                      <StatusBadge status={train.status} />
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-steel-soft pt-3">
                      <div className="col-span-2">
                        <dt className="font-mono text-[9px] tracking-[0.1em] text-graphite/40 uppercase">
                          Route
                        </dt>
                        <dd className="mt-0.5 text-[12px] font-medium text-graphite/80">
                          {formatTrainRoute(train.origin, train.destination)}
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="font-mono text-[9px] tracking-[0.1em] text-graphite/40 uppercase">
                          Schedule (BST)
                        </dt>
                        <dd className="mt-0.5 font-mono text-[12px] text-graphite/75">
                          {formatTrainSchedule(
                            train.departureTime,
                            train.arrivalTime
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[9px] tracking-[0.1em] text-graphite/40 uppercase">
                          Fare
                        </dt>
                        <dd className="mt-0.5 font-mono text-[12px] font-medium text-graphite">
                          {formatTrainFare(train.fareBdt)}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[9px] tracking-[0.1em] text-graphite/40 uppercase">
                          Seats
                        </dt>
                        <dd className="mt-0.5 font-mono text-[12px] text-graphite/70">
                          {train.seatCapacity}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[9px] tracking-[0.1em] text-graphite/40 uppercase">
                          Created by
                        </dt>
                        <dd className="mt-0.5 truncate text-[12px] text-graphite/70">
                          {trainCreatorLabel(train.createdBy)}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-3 flex gap-2">
                      <Link
                        href={`/tickets?trainId=${train.id}`}
                        className={cn(
                          buttonVariants({
                            variant: "rail-outline",
                            size: "sm",
                          }),
                          "h-9 flex-1 gap-1.5 rounded-[4px] text-[12px]"
                        )}
                      >
                        <Ticket aria-hidden="true" className="size-3.5" />
                        Tickets
                      </Link>
                      <Button
                        type="button"
                        variant="rail-outline"
                        size="sm"
                        onClick={() => startEdit(train)}
                        className="h-9 flex-1 gap-1.5 rounded-[4px] text-[12px]"
                      >
                        <Pencil aria-hidden="true" className="size-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleteTarget(train)}
                        className="h-9 flex-1 gap-1.5 rounded-[4px] text-[12px]"
                      >
                        <Trash2 aria-hidden="true" className="size-3.5" />
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null)
          }
        }}
      >
        <AlertDialogContent className="border-steel bg-timetable text-graphite">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[17px] font-semibold text-graphite">
              Delete {deleteTarget?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[13px] leading-relaxed text-graphite/60">
              This removes train {deleteTarget?.code} from the list. Trips that
              already reference it keep their own snapshot, so existing bookings
              are unaffected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-9 rounded-[4px] px-3 text-[12px]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={() => {
                if (deleteTarget) {
                  void handleDelete(deleteTarget)
                }
              }}
              className="h-9 gap-1.5 rounded-[4px] px-3 text-[12px]"
            >
              {deleting ? (
                <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
              ) : (
                <Trash2 aria-hidden="true" className="size-3.5" />
              )}
              {deleting ? "Deleting…" : "Delete train"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function StatusBadge({ status }: { status: TrainStatus }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-mono text-[9px] font-medium tracking-[0.1em] uppercase",
        status === "ACTIVE"
          ? "border-signal/30 bg-signal-soft text-signal-deep"
          : "border-steel bg-concourse text-graphite/60"
      )}
    >
      {STATUS_LABELS[status]}
    </Badge>
  )
}

function ListSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-2.5">
      {[0, 1, 2].map((row) => (
        <div
          key={row}
          className="flex items-center gap-4 rounded-[6px] border border-steel-soft p-3.5"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3 w-44 animate-pulse rounded bg-steel-soft" />
            <div className="h-2.5 w-24 animate-pulse rounded bg-steel-soft" />
          </div>
          <div className="h-7 w-16 animate-pulse rounded bg-steel-soft" />
          <div className="h-7 w-20 animate-pulse rounded bg-steel-soft" />
        </div>
      ))}
    </div>
  )
}
