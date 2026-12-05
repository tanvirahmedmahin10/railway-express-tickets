import type { Metadata } from "next"

import { SearchTrainsView } from "@/components/search-trains-view"

export const metadata: Metadata = {
  title: "Search trains — RailExpress",
  description:
    "Search intercity train trips by route and boarding date, then check seat availability.",
}

function readParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string | string[]
    to?: string | string[]
    date?: string | string[]
    q?: string | string[]
    searched?: string | string[]
  }>
}) {
  const params = await searchParams
  const from = readParam(params.from) ?? ""
  const to = readParam(params.to) ?? ""
  const date = readParam(params.date) ?? ""
  const q = readParam(params.q) ?? ""
  const searched = readParam(params.searched) === "1"
  const autoLoad = Boolean(searched || from || to || date || q)

  return (
    <main className="min-h-[calc(100svh-72px)] bg-concourse">
      <div className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-8 sm:py-10">
        <SearchTrainsView
          initialFrom={from}
          initialTo={to}
          initialDate={date}
          initialQuery={q}
          autoLoad={autoLoad}
        />
      </div>
    </main>
  )
}
