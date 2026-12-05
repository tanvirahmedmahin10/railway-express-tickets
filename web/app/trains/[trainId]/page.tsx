import type { Metadata } from "next"

import { TrainDetailView } from "@/components/train-detail-view"

export const metadata: Metadata = {
  title: "Train details — RailExpress",
  description: "Inspect selected intercity train schedule and coach details.",
}

function readParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function TrainDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ trainId: string }>
  searchParams: Promise<{ date?: string | string[] }>
}) {
  const { trainId } = await params
  const resolvedSearchParams = await searchParams
  const travelDate = readParam(resolvedSearchParams.date) ?? ""

  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <div className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-8 sm:py-10">
        <TrainDetailView trainId={trainId} travelDate={travelDate} />
      </div>
    </main>
  )
}
