import type { Metadata } from "next"

import { TrainTickets } from "@/components/trains/train-tickets"

export const metadata: Metadata = {
  title: "Tickets — RailExpress",
}

function readParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ trainId?: string | string[] }>
}) {
  const params = await searchParams
  const trainId = readParam(params.trainId) ?? ""

  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <div className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-8 sm:py-10">
        <TrainTickets trainId={trainId} />
      </div>
    </main>
  )
}
