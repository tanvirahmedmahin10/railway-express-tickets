import type { Metadata } from "next"

import { PaymentResult } from "@/components/payment-result"

export const metadata: Metadata = {
  title: "Payment successful — RailExpress",
  description: "Your SSLCommerz Sandbox payment result.",
}

function readParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : (value ?? "")
}

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{
    bookingId?: string | string[]
    tranId?: string | string[]
  }>
}) {
  const params = await searchParams

  return (
    <main className="flex min-h-[calc(100svh-72px)] items-center bg-concourse">
      <div className="mx-auto w-full max-w-[720px] px-5 py-12 sm:px-8 sm:py-16">
        <PaymentResult
          variant="success"
          bookingId={readParam(params.bookingId)}
          tranId={readParam(params.tranId)}
        />
      </div>
    </main>
  )
}
