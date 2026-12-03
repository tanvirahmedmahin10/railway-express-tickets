import type { Metadata } from "next"

import { DashboardView } from "@/components/dashboard-view"

export const metadata: Metadata = {
  title: "Dashboard — RailExpress",
  description:
    "Your RailExpress account dashboard with profile details, bookings, and role-specific tools.",
}

export default function DashboardPage() {
  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <DashboardView />
    </main>
  )
}
