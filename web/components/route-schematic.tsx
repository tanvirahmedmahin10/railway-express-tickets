"use client"

import { motion, useReducedMotion, type Variants } from "motion/react"

import { cn } from "@/lib/utils"

type Station = {
  code: string
  name: string
  time: string
  align: "start" | "center" | "end"
  position?: string
  terminal?: boolean
}

const EASE = [0.22, 1, 0.36, 1] as const

const STATIONS: Station[] = [
  {
    code: "DAC",
    name: "Dhaka",
    time: "07:00",
    align: "start",
    terminal: true,
  },
  {
    code: "CMM",
    name: "Cumilla",
    time: "09:02",
    align: "center",
    position: "33.333%",
  },
  {
    code: "FNI",
    name: "Feni",
    time: "10:37",
    align: "center",
    position: "66.666%",
  },
  {
    code: "CTG",
    name: "Chattogram",
    time: "12:40",
    align: "end",
    terminal: true,
  },
]

const container: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.1, delayChildren: 0.25 },
  },
}

const node: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASE },
  },
}

export function RouteSchematic() {
  const reduceMotion = useReducedMotion()

  return (
    <section
      id="sample-route"
      aria-labelledby="sample-route-title"
      className="scroll-mt-24 overflow-hidden rounded-[10px] border border-steel/80 bg-timetable"
    >
      <div className="flex flex-col gap-2 border-b border-steel/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <h2
          id="sample-route-title"
          className="flex items-center gap-2.5 text-[13px] font-semibold text-graphite sm:text-sm"
        >
          <span aria-hidden="true" className="size-1.5 shrink-0 bg-signal" />
          Dhaka
          <span aria-hidden="true" className="font-normal text-graphite/40">
            →
          </span>
          <span className="sr-only">to</span>
          Chattogram
        </h2>
        <p className="flex items-center gap-2 font-mono text-[10px] text-graphite/65 sm:text-[11px]">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-signal motion-safe:animate-pulse"
          />
          Sample service · Intercity · 5h 40m
        </p>
      </div>

      <div className="px-4 pt-7 pb-6 sm:px-6 sm:pt-8 sm:pb-7">
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.5 }}
          variants={container}
          className="relative h-[92px]"
        >
          <motion.div
            aria-hidden="true"
            variants={{
              hidden: { scaleX: 0 },
              show: {
                scaleX: 1,
                transition: { duration: 1.1, ease: EASE },
              },
            }}
            className="rail-track absolute inset-x-0 top-[21px] h-[10px] origin-left border-y-2 border-rail"
          />

          <motion.span
            aria-hidden="true"
            initial={{ left: "4%", opacity: 0 }}
            whileInView={{
              left: reduceMotion ? "50%" : ["4%", "96%"],
              opacity: 1,
            }}
            viewport={{ once: true }}
            transition={
              reduceMotion
                ? { duration: 0.3 }
                : {
                    left: {
                      duration: 16,
                      repeat: Infinity,
                      ease: "easeInOut",
                      repeatDelay: 1,
                    },
                    opacity: { duration: 0.3 },
                  }
            }
            style={{ x: "-50%" }}
            className="absolute top-[18px] z-[5] flex h-4 w-9 items-center justify-center gap-1 rounded-[2px] border-2 border-timetable bg-signal"
          >
            <span className="h-[3px] w-[3px] rounded-[0.5px] bg-white/90" />
            <span className="h-[3px] w-[3px] rounded-[0.5px] bg-white/90" />
          </motion.span>

          {STATIONS.map((station) => (
            <motion.div
              key={station.code}
              variants={node}
              style={
                station.align === "center"
                  ? { left: station.position }
                  : undefined
              }
              className={cn(
                "absolute top-0 flex flex-col whitespace-nowrap",
                station.align === "start" && "left-0 items-start text-left",
                station.align === "center" &&
                  "-translate-x-1/2 items-center text-center",
                station.align === "end" && "right-0 items-end text-right"
              )}
            >
              <span className="h-4 font-mono text-[9px] leading-4 font-medium tracking-[0.1em] text-graphite/65 sm:text-[10px]">
                {station.code}
              </span>
              <span
                aria-hidden="true"
                className="mt-1 flex size-3 shrink-0 items-center justify-center rounded-full border-2 border-rail bg-timetable"
              >
                {station.terminal ? (
                  <span className="size-1 rounded-full bg-signal" />
                ) : null}
              </span>
              <span className="mt-3 text-[11px] leading-[18px] font-medium text-graphite sm:text-[13px]">
                {station.name}
              </span>
              <span className="mt-1 font-mono text-[10px] leading-4 text-graphite/65 sm:text-[11px]">
                {station.time}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-steel/80 px-4 py-3 font-mono text-[10px] text-graphite/65 sm:px-5 sm:text-[11px]">
        <span>Sagarika Express, train 764</span>
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-signal"
          />
          Departs 07:00 from Dhaka
        </span>
      </div>
    </section>
  )
}
