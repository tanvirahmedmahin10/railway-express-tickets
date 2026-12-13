import type { Metadata } from "next"

import { AllBookingsView } from "@/components/bookings/all-bookings-view"
import { Badge } from "@/components/ui/badge"

export const metadata: Metadata = {
  title: "All bookings — RailExpress Admin",
  description:
    "Browse every RailExpress booking with passenger, train, seats, fare, and payment status.",
}

export default function AdminBookingsPage() {
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
            <span aria-hidden="true" className="size-1.5 bg-signal" />
            Admin / Operations
          </p>
          <h1 className="mt-2.5 text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-graphite sm:text-[36px]">
            All bookings
          </h1>
          <p className="mt-2.5 max-w-[64ch] text-[14px] leading-relaxed text-graphite/65 sm:text-[15px]">
            The system-wide booking ledger, newest first. The page requests one
            page at a time; page controls come in a later pass.
          </p>
        </div>

        <Badge
          variant="outline"
          className="border-signal/25 bg-signal-soft font-mono text-[9px] tracking-[0.1em] text-signal uppercase"
        >
          Live from MongoDB
        </Badge>
      </header>

      <AllBookingsView />
    </div>
  )
}
