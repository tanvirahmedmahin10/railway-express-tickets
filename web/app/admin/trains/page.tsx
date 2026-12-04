import type { Metadata } from "next"

import { TrainForm } from "@/components/admin/train-form"
import { Badge } from "@/components/ui/badge"

export const metadata: Metadata = {
  title: "Trains — RailExpress Admin",
  description:
    "Capture train master data for the RailExpress fleet, including name, code, and 2+2 seat capacity.",
}

export default function AdminTrainsPage() {
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
            <span aria-hidden="true" className="size-1.5 bg-signal" />
            Admin / Master data
          </p>
          <h1 className="mt-2.5 text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-graphite sm:text-[36px]">
            Add a train
          </h1>
          <p className="mt-2.5 max-w-[64ch] text-[14px] leading-relaxed text-graphite/65 sm:text-[15px]">
            Capture the fleet record used when scheduling trips. The save
            endpoint is not connected yet, so submitting this form only
            validates and previews the values.
          </p>
        </div>

        <Badge
          variant="outline"
          className="border-signal/25 bg-signal-soft font-mono text-[9px] tracking-[0.1em] text-signal uppercase"
        >
          Form only · no database yet
        </Badge>
      </header>

      <TrainForm />
    </div>
  )
}
