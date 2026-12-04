import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Plus } from "lucide-react"

import { AccessDenied } from "@/components/access-denied"
import { TrainWorkspace } from "@/components/trains/train-workspace"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { normalizeRole } from "@/lib/roles"
import { getSessionUser } from "@/lib/server-session"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "My trains — RailExpress Operator",
  description:
    "Browse the train records your operator account created, then view, edit, or delete them.",
}

export default async function OperatorTrainsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string | string[] }>
}) {
  const user = await getSessionUser()

  if (!user) {
    redirect("/login?next=/operator/trains")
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

  const params = await searchParams
  const created = Array.isArray(params.created)
    ? params.created[0]
    : params.created

  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <div className="mx-auto w-full max-w-[1240px] px-5 py-10 sm:px-8 lg:py-12">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.14em] text-signal uppercase">
              <span aria-hidden="true" className="size-1.5 bg-signal" />
              Operator / Fleet
            </p>
            <h1 className="mt-2.5 text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-graphite sm:text-[36px]">
              My trains
            </h1>
            <p className="mt-2.5 max-w-[64ch] text-[14px] leading-relaxed text-graphite/65 sm:text-[15px]">
              Browse the trains your account created, then view, edit, or delete
              a record. Admins can manage the whole fleet.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Badge
              variant="outline"
              className="border-signal/25 bg-signal-soft font-mono text-[9px] tracking-[0.1em] text-signal uppercase"
            >
              Operator-owned records
            </Badge>
            <Link
              href="/operator/trains/new"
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

        <div className="mt-8">
          <TrainWorkspace scope="operator" createdCode={created ?? null} />
        </div>
      </div>
    </main>
  )
}
