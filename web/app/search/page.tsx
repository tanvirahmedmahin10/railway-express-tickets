import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Search trains — RailExpress",
  description:
    "Search intercity train trips by route and boarding date, then check seat availability.",
}

export default function SearchPage() {
  return <main className="min-h-[calc(100svh-72px)] bg-concourse" />
}
