import type { Metadata } from "next"
import Link from "next/link"
import { Plus } from "lucide-react"

import { TrainWorkspace } from "@/components/trains/train-workspace"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Trains — RailExpress Admin",
  description:
    "Browse the RailExpress fleet, open a train for details, or edit and remove train records.",
}

export default async function AdminTrainsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string | string[] }>
}) {
  const params = await searchParams
  const created = Array.isArray(params.created)
    ? params.created[0]
    : params.created

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
            <span aria-hidden="true" className="size-1.5 bg-signal" />
            Admin / Master data
          </p>
          <h1 className="mt-2.5 text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-graphite sm:text-[36px]">
            Trains
          </h1>
          <p className="mt-2.5 max-w-[64ch] text-[14px] leading-relaxed text-graphite/65 sm:text-[15px]">
            Browse every train in the fleet, then view, edit, or delete a record.
            Each train stores the account that created it.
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
            href="/admin/trains/new"
            className={cn(
              buttonVariants({ variant: "rail" }),
              "h-10 gap-2 rounded-[4px] px-4 text-[13px] font-semibold"
            )}
          >
            <Plus aria-hidden="true" className="size-4" strokeWidth={1.9} />
            New train
          </Link>
        </div>
      </header>

      <TrainWorkspace scope="admin" createdCode={created ?? null} />
    </div>
  )
}
