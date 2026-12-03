import Link from "next/link"

import { cn } from "@/lib/utils"

function RailMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("size-9 shrink-0", className)}
    >
      <rect width="32" height="32" rx="4" fill="#16325B" />
      <g
        stroke="#FFFFFF"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path d="M7 13h18" strokeWidth="1.5" />
        <path d="M7 19h18" strokeWidth="1.5" />
        <path d="M9.5 10.5v11" strokeWidth="1.2" opacity=".5" />
        <path d="M13.5 10.5v11" strokeWidth="1.2" opacity=".5" />
        <path d="M22.5 10.5v11" strokeWidth="1.2" opacity=".5" />
        <path d="M25 10.5v11" strokeWidth="1.2" opacity=".5" />
      </g>
      <circle
        cx="19"
        cy="16"
        r="2.6"
        fill="#0E7C7B"
        stroke="#FFFFFF"
        strokeWidth="1.4"
      />
    </svg>
  )
}

export function RailLogo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "group inline-flex items-center gap-3 rounded-[4px] focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timetable focus-visible:outline-none",
        className
      )}
    >
      <RailMark />
      <span className="flex items-baseline gap-2">
        <span className="text-[19px] leading-none font-semibold tracking-[-0.025em] text-graphite">
          RailExpress
        </span>
        <span className="hidden rounded-[2px] border border-steel px-1.5 py-1 font-mono text-[9px] leading-none font-medium text-signal sm:inline-block">
          BD
        </span>
      </span>
    </Link>
  )
}

export { RailMark }
