import type { Metadata } from "next"

import { ComingNext } from "@/components/coming-next"

export const metadata: Metadata = {
  title: "Search trains — RailExpress",
  description:
    "Search intercity train trips by route and boarding date, then check seat availability.",
}

export default function SearchPage() {
  return (
    <ComingNext
      eyebrow="Passenger / Search trains"
      title="Trip search is next."
      description="Route and date search, seat availability, and the hand-off into booking will be built here. The dashboard link now resolves so no role lands on a 404 while these pages are written."
    />
  )
}
