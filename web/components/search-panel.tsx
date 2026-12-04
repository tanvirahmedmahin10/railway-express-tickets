"use client"

import { type FormEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeftRight, ChevronDown, Search } from "lucide-react"
import { motion } from "motion/react"

import { cn } from "@/lib/utils"

const STATIONS = [
  { code: "DAC", name: "Dhaka" },
  { code: "CMM", name: "Cumilla" },
  { code: "FNI", name: "Feni" },
  { code: "CTG", name: "Chattogram" },
  { code: "SYL", name: "Sylhet" },
  { code: "RJSH", name: "Rajshahi" },
  { code: "KHL", name: "Khulna" },
  { code: "CXB", name: "Cox's Bazar" },
] as const

const labelClass =
  "font-mono text-[10px] font-medium tracking-[0.12em] text-graphite/65 uppercase"

const fieldClass =
  "relative min-w-0 px-4 py-3.5 transition-colors focus-within:bg-concourse/70 focus-within:ring-2 focus-within:ring-signal focus-within:ring-inset sm:px-5"

const selectClass =
  "w-full cursor-pointer appearance-none bg-transparent pr-6 text-[15px] font-medium text-graphite outline-none sm:text-base"

export function SearchPanel() {
  const router = useRouter()
  const [from, setFrom] = useState("DAC")
  const [to, setTo] = useState("CTG")
  const [date, setDate] = useState("")
  const [turn, setTurn] = useState(0)

  const fromStation = STATIONS.find((station) => station.code === from)
  const toStation = STATIONS.find((station) => station.code === to)

  function swapStations() {
    setFrom(to)
    setTo(from)
    setTurn((value) => value + 180)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const params = new URLSearchParams({ from, to })

    if (date) {
      params.set("date", date)
    }

    router.push(`/search?${params.toString()}`)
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
              {fromStation?.code}
            </span>
          </div>
          <div className="relative mt-1.5">
            <select
              id="from-station"
              name="from"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className={selectClass}
            >
              {STATIONS.filter((station) => station.code !== to).map(
                (station) => (
                  <option key={station.code} value={station.code}>
                    {station.name}
                  </option>
                )
              )}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-0 size-4 -translate-y-1/2 text-graphite/40"
              strokeWidth={1.8}
            />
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
              {toStation?.code}
            </span>
          </div>
          <div className="relative mt-1.5">
            <select
              id="to-station"
              name="to"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className={selectClass}
            >
              {STATIONS.filter((station) => station.code !== from).map(
                (station) => (
                  <option key={station.code} value={station.code}>
                    {station.name}
                  </option>
                )
              )}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-0 size-4 -translate-y-1/2 text-graphite/40"
              strokeWidth={1.8}
            />
          </div>
        </div>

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
          className="group/cta col-span-2 flex min-h-[64px] items-center justify-center gap-2.5 border-t border-steel/80 bg-signal px-6 py-4 text-[15px] font-semibold text-white transition-colors hover:bg-signal-deep focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none focus-visible:ring-inset active:bg-signal-deep sm:col-span-1 lg:col-span-1 lg:min-h-0 lg:border-t-0 lg:border-l lg:border-steel/80"
        >
          <Search
            aria-hidden="true"
            className="size-[18px] transition-transform duration-300 group-hover/cta:-rotate-6"
            strokeWidth={2}
          />
          Search trains
        </button>
      </div>
    </form>
  )
}
