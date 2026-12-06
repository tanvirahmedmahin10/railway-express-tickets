import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { BookingsView } from "@/components/bookings/bookings-view"
import { getSessionUser } from "@/lib/server-session"

export const metadata: Metadata = {
  title: "My bookings — RailExpress",
  description:
    "Your RailExpress bookings, passengers, seats, and payment actions in one place.",
}

function readParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string | string[] }>
}) {
  const user = await getSessionUser()

  if (!user) {
    redirect("/login?next=/bookings")
  }

  const params = await searchParams
  const createdId = readParam(params.created) ?? ""

  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <div className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-8 sm:py-10">
        <BookingsView createdId={createdId} />
      </div>
    </main>
  )
}
