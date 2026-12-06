import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { PaymentReview } from "@/components/payment-review"
import { withNextParam } from "@/lib/auth-redirect"
import { getSessionUser } from "@/lib/server-session"

export const metadata: Metadata = {
  title: "Review & pay — RailExpress",
  description: "Review your saved booking details and continue to payment.",
}

export default async function PaymentPage({
  params,
}: {
  params: Promise<{ bookingId: string }>
}) {
  const { bookingId } = await params

  if (!(await getSessionUser())) {
    redirect(withNextParam("/login", `/payment/${bookingId}`))
  }

  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <div className="mx-auto w-full max-w-[1100px] px-5 py-8 sm:px-8 sm:py-10">
        <PaymentReview bookingId={bookingId} />
      </div>
    </main>
  )
}
