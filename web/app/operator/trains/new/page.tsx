import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, Plus } from "lucide-react"

import { AccessDenied } from "@/components/access-denied"
import { TrainCreate } from "@/components/trains/train-create"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { normalizeRole } from "@/lib/roles"
import { getSessionUser } from "@/lib/server-session"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "New train — RailExpress Operator",
  description:
    "Add a train to your operator fleet with a unique code, 1–100 seat capacity, and 2+2 seat layout.",
}

export default async function OperatorNewTrainPage() {
  const user = await getSessionUser()

  if (!user) {
    redirect("/login?next=/operator/trains/new")
  }

  const role = normalizeRole(user.role)

  if (role !== "operator" && role !== "admin") {
    return (
      <AccessDenied
        title="The operator workspace is for staff"
        message={`You are signed in as ${user.email} with the ${role} role. Train management is limited to operators and admins.`}
      />
    )
  }

  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <div className="mx-auto w-full max-w-[1240px] px-5 py-10 sm:px-8 lg:py-12">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
              <span aria-hidden="true" className="size-1.5 bg-signal" />
              Operator / Fleet / New
            </p>
            <h1 className="mt-2.5 text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-graphite sm:text-[36px]">
              Add a new train
            </h1>
            <p className="mt-2.5 max-w-[64ch] text-[14px] leading-relaxed text-graphite/65 sm:text-[15px]">
              Create a train and it is saved with your account as the creator.
              You can edit or delete only the trains you created; admins can
              manage the whole fleet.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Badge
              variant="outline"
              className="border-signal/25 bg-signal-soft font-mono text-[9px] tracking-[0.1em] text-signal uppercase"
            >
              Operator-owned record
            </Badge>
            <Link
              href="/operator/trains"
              className={cn(
                buttonVariants({ variant: "rail-outline" }),
                "h-10 gap-2 rounded-[4px] px-4 text-[13px] font-semibold"
              )}
            >
              <ArrowLeft
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.9}
              />
              Back to my trains
            </Link>
          </div>
        </header>

        <div className="mt-8">
          <TrainCreate listHref="/operator/trains" />
        </div>

        <p className="mt-6 flex items-center gap-2 text-[12px] leading-relaxed text-graphite/45">
          <Plus aria-hidden="true" className="size-3.5 shrink-0" />
          Need to change a train later? Use Edit on your trains list.
        </p>
      </div>
    </main>
  )
}
