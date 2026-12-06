import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { TrainDetailView } from "@/components/train-detail-view"
import { withNextParam } from "@/lib/auth-redirect"
import { getSessionUser } from "@/lib/server-session"

export const metadata: Metadata = {
  title: "Book train — RailExpress",
  description: "Review your chosen intercity train and proceed with booking.",
}

function readParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function TrainDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ trainId: string }>
  searchParams: Promise<{
    from?: string | string[]
    to?: string | string[]
    date?: string | string[]
    q?: string | string[]
  }>
}) {
  const { trainId } = await params
  const resolvedSearchParams = await searchParams
  const from = readParam(resolvedSearchParams.from) ?? ""
  const to = readParam(resolvedSearchParams.to) ?? ""
  const travelDate = readParam(resolvedSearchParams.date) ?? ""
  const q = readParam(resolvedSearchParams.q) ?? ""

  const query = new URLSearchParams()
  if (from) query.set("from", from)
  if (to) query.set("to", to)
  if (travelDate) query.set("date", travelDate)
  if (q) query.set("q", q)

  const currentHref = query.toString()
    ? `/trains/${trainId}?${query.toString()}`
    : `/trains/${trainId}`

  if (!(await getSessionUser())) {
    redirect(withNextParam("/login", currentHref))
  }

  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <div className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-8 sm:py-10">
        <TrainDetailView
          trainId={trainId}
          searchFrom={from}
          searchTo={to}
          travelDate={travelDate}
          searchQuery={q}
        />
      </div>
    </main>
  )
}
