"use client"

import Image from "next/image"
import { ArrowDown, Check } from "lucide-react"
import { MotionConfig, motion, type Variants } from "motion/react"

import { RouteSchematic } from "@/components/route-schematic"
import { SearchPanel } from "@/components/search-panel"

const EASE = [0.22, 1, 0.36, 1] as const

const container: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
}

const item: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: EASE },
  },
}

const facts = [
  { label: "First train", value: "07:00" },
  { label: "Journey", value: "5h 40m" },
  { label: "Daily trains", value: "4" },
] as const

export function Hero() {
  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-labelledby="hero-heading"
        className="relative bg-concourse pb-14 sm:pb-16 lg:pb-20"
      >
        <div className="mx-auto w-full max-w-[1200px] px-5 pt-4 sm:px-8 sm:pt-6">
          <div className="relative overflow-hidden rounded-[12px] border border-rail-deep/30 bg-rail">
            <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
              <div className="rail-grid relative z-10 order-2 px-6 pt-9 pb-16 sm:px-9 sm:pt-11 sm:pb-20 lg:order-1 lg:flex lg:flex-col lg:justify-center lg:px-11 lg:pt-14 lg:pb-28 xl:px-14">
                <motion.div
                  variants={container}
                  initial="hidden"
                  animate="show"
                  className="relative max-w-[36rem]"
                >
                  <motion.p
                    variants={item}
                    className="flex items-center gap-3 font-mono text-[10px] font-medium tracking-[0.18em] text-white/70 uppercase sm:text-[11px]"
                  >
                    <span
                      aria-hidden="true"
                      className="relative flex size-2 shrink-0 items-center justify-center"
                    >
                      <span className="absolute size-2 rounded-full bg-signal motion-safe:animate-ping" />
                      <span className="relative size-1.5 rounded-full bg-signal" />
                    </span>
                    Intercity rail · Bangladesh
                  </motion.p>

                  <motion.h1
                    variants={item}
                    id="hero-heading"
                    className="mt-5 text-[clamp(2.1rem,5vw,3.9rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-pretty text-white"
                  >
                    Your Journey,
                    <br /> Just a Ticket Away
                    <span className="text-signal">.</span>
                  </motion.h1>

                  <motion.p
                    variants={item}
                    className="mt-5 max-w-[42ch] text-[15px] leading-7 text-white/70 sm:text-base sm:leading-[1.75]"
                  >
                    Book intercity train tickets across Bangladesh — compare
                    schedules, choose your seat, and travel with confidence.
                  </motion.p>

                  <motion.dl
                    variants={item}
                    className="mt-9 grid max-w-md grid-cols-3 divide-x divide-white/15 border-y border-white/15"
                  >
                    {facts.map((fact) => (
                      <div
                        key={fact.label}
                        className="py-3 pr-3 pl-3 first:pl-0 last:pr-0"
                      >
                        <dt className="font-mono text-[9px] tracking-[0.16em] text-white/60 uppercase">
                          {fact.label}
                        </dt>
                        <dd className="mt-1.5 font-mono text-lg leading-none font-medium text-white tabular-nums">
                          {fact.value}
                        </dd>
                      </div>
                    ))}
                  </motion.dl>

                  <motion.ul
                    variants={item}
                    className="mt-6 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[10px] tracking-[0.06em] text-white/65 uppercase"
                  >
                    {[
                      "Seat selection",
                      "Instant confirmation",
                      "Secure payment",
                    ].map((feature) => (
                      <li key={feature} className="flex items-center gap-1.5">
                        <Check
                          aria-hidden="true"
                          className="size-3 text-signal"
                          strokeWidth={2.5}
                        />
                        {feature}
                      </li>
                    ))}
                  </motion.ul>

                  <motion.div variants={item} className="mt-6">
                    <a
                      href="#sample-route"
                      className="group inline-flex items-center gap-2 rounded-[4px] text-sm font-medium text-white/80 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4 focus-visible:ring-offset-rail focus-visible:outline-none"
                    >
                      See the route and schedule
                      <ArrowDown
                        aria-hidden="true"
                        className="size-4 transition-transform duration-300 group-hover:translate-y-0.5"
                        strokeWidth={1.8}
                      />
                    </a>
                  </motion.div>
                </motion.div>
              </div>

              <div className="relative order-1 min-h-[260px] overflow-hidden border-b border-white/10 sm:min-h-[340px] lg:order-2 lg:min-h-[600px] lg:border-b-0 lg:border-l">
                <motion.div
                  initial={{ scale: 1.08 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 1.8, ease: EASE }}
                  className="absolute inset-0"
                >
                  <motion.div
                    animate={{ scale: [1, 1.035, 1] }}
                    transition={{
                      duration: 28,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: 2,
                    }}
                    className="absolute inset-0"
                  >
                    {/* Photo: "Shonar Bangla Express" by Ifthekhar Omer, CC BY-SA 4.0, via Wikimedia Commons. */}
                    <Image
                      src="/images/hero-railway.jpg"
                      alt="An intercity train at a station platform in Bangladesh."
                      fill
                      preload
                      sizes="(max-width: 1023px) 100vw, 560px"
                      className="object-cover object-[64%_center] saturate-[0.9]"
                    />
                  </motion.div>
                </motion.div>

                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-rail/20"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-rail-deep/85 via-rail-deep/20 to-transparent"
                />

                <motion.p
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.45, duration: 0.5, ease: EASE }}
                  className="absolute top-4 right-4 inline-flex items-center gap-2 rounded-[4px] border border-white/15 bg-rail-deep/85 px-3 py-1.5 font-mono text-[9px] font-medium tracking-[0.14em] text-white/80 uppercase sm:top-5 sm:right-5"
                >
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-signal"
                  />
                  DAC → CTG
                </motion.p>

                <a
                  href="https://commons.wikimedia.org/wiki/File:Shonar_Bangla_Express.jpg"
                  target="_blank"
                  rel="noreferrer"
                  className="absolute bottom-4 left-4 inline-flex max-w-[calc(100%-2rem)] items-center rounded-[3px] bg-rail-deep/85 px-2 py-1 text-[10px] leading-4 text-white/75 underline-offset-2 transition-colors hover:text-white hover:underline focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none sm:left-5 lg:bottom-16"
                >
                  Photo: Ifthekhar Omer · CC BY-SA 4.0
                </a>
              </div>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.7, ease: EASE }}
            className="relative z-20 -mt-10 px-2 sm:-mt-12 sm:px-6 lg:-mt-14 lg:px-10"
          >
            <SearchPanel />
          </motion.div>

          <div className="mt-6 sm:mt-7">
            <RouteSchematic />
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
