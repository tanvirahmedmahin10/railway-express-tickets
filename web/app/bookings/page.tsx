import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { AccessDenied } from "@/components/access-denied"
import { ComingNext } from "@/components/coming-next"
import { normalizeRole } from "@/lib/roles"
import { getSessionUser } from "@/lib/server-session"

export const metadata: Metadata = {
  title: "My bookings — RailExpress",
  description:
    "Your RailExpress tickets, PNRs, and journey history in one place.",
}

export default async function BookingsPage() {
  const user = await getSessionUser()

  if (!user) {
    redirect("/login?next=/bookings")
  }

  const role = normalizeRole(user.role)

  if (role !== "passenger") {
    return (
      <AccessDenied
        title="Booking history is passenger-only"
        message={`You are signed in as ${user.email} with the ${role} role. Staff accounts book through counter and admin tools instead.`}
      />
    )
  }

  return (
    <ComingNext
      eyebrow="Passenger / My bookings"
      title="Your bookings are next."
      description="Confirmed tickets, PNR lookup, and journey history will be listed on this page. Until then, seats, fares, and payments are still being wired up on the API."
    />
  )
}
