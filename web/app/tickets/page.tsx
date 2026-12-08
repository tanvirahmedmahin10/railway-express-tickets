import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Tickets — RailExpress",
}

export default function TicketsPage() {
  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse" />
  )
}
