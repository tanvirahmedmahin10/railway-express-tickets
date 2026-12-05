"use client"

import { type FormEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeftRight, Search, X } from "lucide-react"
import { motion } from "motion/react"

import { cn } from "@/lib/utils"

export const SEARCH_STATIONS = [
  { code: "DAC", name: "Dhaka" },
  { code: "BHB", name: "Bhairab" },
  { code: "CMM", name: "Cumilla" },
  { code: "FNI", name: "Feni" },
  { code: "CTG", name: "Chattogram" },
  { code: "SYL", name: "Sylhet" },
  { code: "RJSH", name: "Rajshahi" },
  { code: "KHL", name: "Khulna" },
  { code: "CXB", name: "Cox's Bazar" },
] as const

export type SearchCriteria = {
  from: string
  to: string
  date: string
  q: string
}

export function stationNameFromCode(value: string) {
  const trimmed = value.trim()
  if (!trimmed) {
    return ""
  }

  const upper = trimmed.toUpperCase()
  const match = SEARCH_STATIONS.find((station) => station.code === upper)
  return match ? match.name : trimmed
}

function stationCodeHint(value: string) {
  const trimmed = value.trim()
  if (!trimmed) {
    return "ANY"
  }

  const lower = trimmed.toLowerCase()
  const match = SEARCH_STATIONS.find(
    (station) =>
      station.code.toLowerCase() === lower ||
      station.name.toLowerCase() === lower ||
      station.name.toLowerCase().startsWith(lower)
  )

  return match ? match.code : "TEXT"
}

const labelClass =
  "font-mono text-[10px] font-medium tracking-[0.12em] text-graphite/65 uppercase"

const fieldClass =
  "relative min-w-0 px-4 py-3.5 transition-colors focus-within:bg-concourse/70 focus-within:ring-2 focus-within:ring-signal focus-within:ring-inset sm:px-5"

const stationInputClass =
  "w-full min-w-0 bg-transparent pr-7 text-[15px] font-medium text-graphite placeholder:font-normal placeholder:text-graphite/40 outline-none sm:text-base"

export function SearchPanel({
  initialFrom = "",
  initialTo = "",
  initialDate = "",
  initialQuery = "",
  loading = false,
  onSearch,
}: {
  initialFrom?: string
  initialTo?: string
  initialDate?: string
  initialQuery?: string
  loading?: boolean
  onSearch?: (criteria: SearchCriteria) => void
} = {}) {
  const router = useRouter()
  const [from, setFrom] = useState<string>(stationNameFromCode(initialFrom))
  const [to, setTo] = useState<string>(stationNameFromCode(initialTo))
  const [date, setDate] = useState<string>(initialDate)
  const [query, setQuery] = useState<string>(initialQuery)
  const [turn, setTurn] = useState(0)

  function swapStations() {
    setFrom(to)
    setTo(from)
    setTurn((value) => value + 180)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedFrom = from.trim()
    const trimmedTo = to.trim()
    const trimmedQuery = query.trim()
    const params = new URLSearchParams()

    if (trimmedFrom) {
      params.set("from", trimmedFrom)
    }

    if (trimmedTo) {
      params.set("to", trimmedTo)
    }

    if (date) {
      params.set("date", date)
    }

    if (trimmedQuery) {
      params.set("q", trimmedQuery)
    }

    params.set("searched", "1")
    const targetUrl = `/search?${params.toString()}`

    if (onSearch) {
      router.replace(targetUrl, { scroll: false })
      onSearch({
        from: trimmedFrom,
        to: trimmedTo,
        date,
        q: trimmedQuery,
      })
      return
    }

    router.push(targetUrl)
  }

  return (
    <form
      action="/search"
      method="get"
      onSubmit={handleSubmit}
      aria-label="Search trains"
      className="overflow-hidden rounded-[10px] border border-steel/80 bg-timetable shadow-[0_26px_60px_-34px_rgba(17,28,40,0.55)]"
    >
      <div aria-hidden="true" className="h-[3px] bg-signal" />

      <div className="flex items-center justify-between gap-3 bg-rail px-4 py-3 sm:px-5">
        <p className="flex items-center gap-2 text-[12px] font-medium text-white">
          <span aria-hidden="true" className="size-1.5 bg-signal" />
          Plan your journey
        </p>
        <p className="font-mono text-[9px] tracking-[0.12em] text-white/60 uppercase sm:text-[10px]">
          One-way · BDT
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.1fr)_minmax(0,0.9fr)_15rem]">
        <div className={cn(fieldClass, "border-r border-steel/80")}>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="from-station" className={labelClass}>
              From
            </label>
            <span
              aria-hidden="true"
              className="font-mono text-[10px] font-medium text-signal"
            >
              {stationCodeHint(from)}
            </span>
          </div>
          <div className="relative mt-1.5 flex items-center">
            <input
              id="from-station"
              name="from"
              type="text"
              list="search-station-options"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              maxLength={80}
              autoComplete="off"
              placeholder="Any origin (e.g. Dhaka)"
              className={stationInputClass}
            />
            {from ? (
              <button
                type="button"
                onClick={() => setFrom("")}
                aria-label="Clear origin station"
                className="absolute right-0 flex size-6 items-center justify-center rounded-[4px] text-graphite/45 transition-colors hover:bg-steel-soft hover:text-graphite focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <div className={fieldClass}>
          <motion.button
            type="button"
            onClick={swapStations}
            aria-label="Swap origin and destination"
            animate={{ rotate: turn }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="absolute top-1/2 -left-4 z-10 flex size-8 -translate-y-1/2 items-center justify-center rounded-[4px] border border-steel bg-timetable text-rail shadow-[0_1px_2px_rgba(17,28,40,0.12)] transition-colors hover:border-rail hover:bg-rail hover:text-white focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable focus-visible:outline-none"
          >
            <ArrowLeftRight
              aria-hidden="true"
              className="size-3.5"
              strokeWidth={2}
            />
          </motion.button>

          <div className="flex items-center justify-between gap-2">
            <label htmlFor="to-station" className={labelClass}>
              To
            </label>
            <span
              aria-hidden="true"
              className="font-mono text-[10px] font-medium text-signal"
            >
              {stationCodeHint(to)}
            </span>
          </div>
          <div className="relative mt-1.5 flex items-center">
            <input
              id="to-station"
              name="to"
              type="text"
              list="search-station-options"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              maxLength={80}
              autoComplete="off"
              placeholder="Any destination (e.g. Chattogram)"
              className={stationInputClass}
            />
            {to ? (
              <button
                type="button"
                onClick={() => setTo("")}
                aria-label="Clear destination station"
                className="absolute right-0 flex size-6 items-center justify-center rounded-[4px] text-graphite/45 transition-colors hover:bg-steel-soft hover:text-graphite focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <datalist id="search-station-options">
          {SEARCH_STATIONS.map((station) => (
            <option key={station.code} value={station.name} />
          ))}
        </datalist>

        <div
          className={cn(
            fieldClass,
            "col-span-2 border-t border-steel/80 sm:col-span-1 sm:border-r lg:border-t-0 lg:border-r-0 lg:border-l"
          )}
        >
          <label htmlFor="journey-date" className={labelClass}>
            Journey date
          </label>
          <input
            id="journey-date"
            name="date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="mt-2 w-full min-w-0 bg-transparent font-mono text-[13px] font-medium text-graphite [color-scheme:light] outline-none sm:text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="group/cta col-span-2 flex min-h-[64px] items-center justify-center gap-2.5 border-t border-steel/80 bg-signal px-6 py-4 text-[15px] font-semibold text-white transition-colors hover:bg-signal-deep focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none focus-visible:ring-inset active:bg-signal-deep disabled:cursor-not-allowed disabled:opacity-75 sm:col-span-1 lg:col-span-1 lg:min-h-0 lg:border-t-0 lg:border-l lg:border-steel/80"
        >
          <Search
            aria-hidden="true"
            className="size-[18px] transition-transform duration-300 group-hover/cta:-rotate-6"
            strokeWidth={2}
          />
          {loading ? "Loading…" : "Search trains"}
        </button>
      </div>

      <div
        className={cn(
          fieldClass,
          "flex items-center gap-3 border-t border-steel/80 bg-concourse/35 py-3"
        )}
      >
        <Search
          aria-hidden="true"
          className="size-4 shrink-0 text-graphite/45"
          strokeWidth={1.8}
        />
        <label htmlFor="train-keyword" className="sr-only">
          Search by train name, code, or station
        </label>
        <input
          id="train-keyword"
          name="q"
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          maxLength={100}
          autoComplete="off"
          placeholder="Optional: type a train name, number, or station (e.g. Suborna, 701, Sylhet)…"
          className="w-full min-w-0 bg-transparent text-[14px] text-graphite placeholder:text-graphite/45 outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search text"
            className="flex size-7 shrink-0 items-center justify-center rounded-[4px] text-graphite/50 transition-colors hover:bg-steel-soft hover:text-graphite focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none"
          >
            <X aria-hidden="true" className="size-3.5" />
          </button>
        ) : null}
      </div>
    </form>
  )
}
