import Link from "next/link"
import { ArrowLeft, Construction, type LucideIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function ComingNext({
  eyebrow,
  title,
  description,
  icon: Icon = Construction,
  backHref = "/dashboard",
  backLabel = "Back to dashboard",
}: {
  eyebrow: string
  title: string
  description: string
  icon?: LucideIcon
  backHref?: string
  backLabel?: string
}) {
  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <div className="mx-auto w-full max-w-[720px] px-5 py-12 sm:px-8 sm:py-16">
        <div className="rounded-[10px] border border-steel bg-timetable p-7 shadow-[0_24px_60px_-50px_rgba(17,28,40,0.45)] sm:p-9">
          <span className="flex size-12 items-center justify-center rounded-full bg-concourse text-rail">
            <Icon aria-hidden="true" className="size-5" strokeWidth={1.8} />
          </span>
          <p className="mt-5 font-mono text-[9px] font-medium tracking-[0.14em] text-signal uppercase">
            {eyebrow}
          </p>
          <h1 className="mt-2 text-[26px] leading-tight font-semibold tracking-[-0.025em] text-graphite sm:text-[30px]">
            {title}
          </h1>
          <p className="mt-2.5 max-w-[58ch] text-[14px] leading-relaxed text-graphite/60">
            {description}
          </p>

          <div className="mt-6">
            <Link
              href={backHref}
              className={cn(
                buttonVariants({ variant: "rail" }),
                "h-10 gap-2 rounded-[4px] px-4 text-[13px] font-semibold"
              )}
            >
              <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.8} />
              {backLabel}
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
