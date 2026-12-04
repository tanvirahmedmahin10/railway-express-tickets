import Link from "next/link"
import { ShieldAlert } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Shown when a signed-in account opens a route its role cannot use. Guests are
 * redirected to `/login` before a page renders, so there is no signed-out card.
 */
export function AccessDenied({
  title,
  message,
}: {
  title: string
  message: string
}) {
  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <div className="mx-auto w-full max-w-[620px] px-5 py-12 sm:px-8 sm:py-16">
        <div className="rounded-[10px] border border-steel bg-timetable p-7 shadow-[0_24px_60px_-50px_rgba(17,28,40,0.45)] sm:p-9">
          <span className="flex size-12 items-center justify-center rounded-full bg-concourse text-rail">
            <ShieldAlert
              aria-hidden="true"
              className="size-5"
              strokeWidth={1.8}
            />
          </span>
          <p className="mt-5 font-mono text-[9px] font-medium tracking-[0.14em] text-signal uppercase">
            Access restricted / FR-AUTH-03
          </p>
          <h1 className="mt-2 text-[25px] leading-tight font-semibold tracking-[-0.025em] text-graphite sm:text-[29px]">
            {title}
          </h1>
          <p className="mt-2.5 max-w-[56ch] text-[14px] leading-relaxed text-graphite/60">
            {message}
          </p>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ variant: "rail" }),
                "h-10 gap-2 rounded-[4px] px-4 text-[13px] font-semibold"
              )}
            >
              <ShieldAlert
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.8}
              />
              Go to my dashboard
            </Link>
            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "rail-outline" }),
                "h-10 gap-2 rounded-[4px] px-4 text-[13px] font-semibold"
              )}
            >
              Public site
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
