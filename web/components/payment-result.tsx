import Link from "next/link"
import {
  CheckCircle2,
  CircleAlert,
  CircleX,
  type LucideIcon,
} from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type PaymentResultVariant = "success" | "failure" | "cancelled"

const RESULT_COPY: Record<
  PaymentResultVariant,
  {
    eyebrow: string
    title: string
    description: string
    icon: LucideIcon
    cardClass: string
    iconClass: string
    secondaryHref: string
    secondaryLabel: string
  }
> = {
  success: {
    eyebrow: "Checkout / Payment received",
    title: "Payment successful.",
    description:
      "SSLCommerz Sandbox reported this payment as successful. This demo build does not confirm bookings or issue tickets from the gateway result yet, so your saved booking keeps its current status.",
    icon: CheckCircle2,
    cardClass: "border-signal/35",
    iconClass: "bg-signal-soft text-signal-deep",
    secondaryHref: "/search",
    secondaryLabel: "Book another journey",
  },
  failure: {
    eyebrow: "Checkout / Payment failed",
    title: "Payment failed.",
    description:
      "The payment was not completed. No money was charged, and your saved booking is unchanged — it stays unpaid until a payment succeeds.",
    icon: CircleAlert,
    cardClass: "border-destructive/25",
    iconClass: "bg-destructive/10 text-destructive",
    secondaryHref: "/search",
    secondaryLabel: "Back to search",
  },
  cancelled: {
    eyebrow: "Checkout / Payment cancelled",
    title: "Payment cancelled.",
    description:
      "Checkout was cancelled at SSLCommerz Sandbox, so no payment was taken. Your saved booking is unchanged and still waiting for payment.",
    icon: CircleX,
    cardClass: "border-steel",
    iconClass: "bg-concourse text-graphite/70",
    secondaryHref: "/search",
    secondaryLabel: "Back to search",
  },
}

export function PaymentResult({
  variant,
  bookingId,
  tranId,
}: {
  variant: PaymentResultVariant
  bookingId?: string
  tranId?: string
}) {
  const copy = RESULT_COPY[variant]
  const Icon = copy.icon

  const primaryAction =
    variant === "success"
      ? { href: "/bookings", label: "View my bookings" }
      : {
          href: bookingId ? `/payment/${bookingId}` : "/bookings",
          label: bookingId ? "Try payment again" : "View my bookings",
        }

  return (
    <div
      className={cn(
        "rounded-[10px] border bg-timetable p-7 shadow-[0_24px_60px_-50px_rgba(17,28,40,0.45)] sm:p-9",
        copy.cardClass
      )}
    >
      <span
        className={cn(
          "flex size-12 items-center justify-center rounded-full",
          copy.iconClass
        )}
      >
        <Icon aria-hidden="true" className="size-6" strokeWidth={1.8} />
      </span>

      <p className="mt-5 font-mono text-[9px] font-medium tracking-[0.14em] text-signal uppercase">
        {copy.eyebrow}
      </p>
      <h1 className="mt-2 text-[26px] leading-tight font-semibold tracking-[-0.025em] text-graphite sm:text-[30px]">
        {copy.title}
      </h1>
      <p className="mt-3 text-[14px] leading-relaxed text-graphite/65">
        {copy.description}
      </p>

      {bookingId || tranId ? (
        <dl className="mt-6 grid gap-4 rounded-[8px] border border-steel-soft bg-concourse/40 px-4 py-4 sm:grid-cols-2">
          {bookingId ? (
            <div>
              <dt className="font-mono text-[10px] tracking-[0.12em] text-graphite/50 uppercase">
                Booking reference
              </dt>
              <dd className="mt-1 font-mono text-[12px] break-all text-graphite">
                {bookingId}
              </dd>
            </div>
          ) : null}
          {tranId ? (
            <div>
              <dt className="font-mono text-[10px] tracking-[0.12em] text-graphite/50 uppercase">
                Transaction id
              </dt>
              <dd className="mt-1 font-mono text-[12px] break-all text-graphite">
                {tranId}
              </dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          href={primaryAction.href}
          className={cn(
            buttonVariants({ variant: "rail" }),
            "h-11 rounded-[4px] px-5 text-[13px] font-semibold"
          )}
        >
          {primaryAction.label}
        </Link>
        <Link
          href={copy.secondaryHref}
          className={cn(
            buttonVariants({ variant: "rail-outline" }),
            "h-11 rounded-[4px] px-5 text-[13px] font-semibold"
          )}
        >
          {copy.secondaryLabel}
        </Link>
      </div>

      <p className="mt-6 font-mono text-[10px] tracking-[0.06em] text-graphite/45 uppercase">
        SSLCommerz Sandbox mode — test credentials only, no real money is
        charged.
      </p>
    </div>
  )
}
