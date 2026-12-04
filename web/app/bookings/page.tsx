import type { Metadata } from "next"

import { ComingNext } from "@/components/coming-next"

export const metadata: Metadata = {
  title: "My bookings — RailExpress",
  description:
    "Your RailExpress tickets, PNRs, and journey history in one place.",
}

export default function BookingsPage() {
  return (
    <ComingNext
      eyebrow="Passenger / My bookings"
      title="Your bookings are next."
      description="Confirmed tickets, PNR lookup, and journey history will be listed on this page. Until then, seats, fares, and payments are still being wired up on the API."
    />
  )
}
