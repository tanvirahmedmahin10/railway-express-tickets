import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, Plus } from "lucide-react"

import { TrainCreate } from "@/components/trains/train-create"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "New train — RailExpress Admin",
  description:
    "Add a train to the RailExpress fleet with a unique code, 1–100 seat capacity, and 2+2 seat layout.",
}

export default function AdminNewTrainPage() {
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
            <span aria-hidden="true" className="size-1.5 bg-signal" />
            Admin / Master data / Trains
          </p>
          <h1 className="mt-2.5 text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-graphite sm:text-[36px]">
            Add a new train
          </h1>
          <p className="mt-2.5 max-w-[64ch] text-[14px] leading-relaxed text-graphite/65 sm:text-[15px]">
            Create a fleet record with a unique code, its route and schedule, and
            a seat capacity from 1 to 100. Your account is stored as the creator.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Badge
            variant="outline"
            className="border-signal/25 bg-signal-soft font-mono text-[9px] tracking-[0.1em] text-signal uppercase"
          >
            Saved to MongoDB
          </Badge>
          <Link
            href="/admin/trains"
            className={cn(
              buttonVariants({ variant: "rail-outline" }),
              "h-10 gap-2 rounded-[4px] px-4 text-[13px] font-semibold"
            )}
          >
            <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.9} />
            Back to trains
          </Link>
        </div>
      </header>

      <TrainCreate listHref="/admin/trains" />

      <p className="flex items-center gap-2 text-[12px] leading-relaxed text-graphite/45">
        <Plus aria-hidden="true" className="size-3.5 shrink-0" />
        Need to change a train later? Use Edit on the trains list.
      </p>
    </div>
  )
}
