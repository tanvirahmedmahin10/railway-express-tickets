"use client"

import { useState } from "react"

import { cn } from "@/lib/utils"

const PLACEHOLDER = "/images/avatar-placeholder.svg"

export function UserAvatar({
  name,
  image,
  className,
}: {
  name: string
  image?: string | null
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const src = image && !failed ? image : PLACEHOLDER

  return (
    <span
      className={cn(
        "relative inline-flex size-8 shrink-0 overflow-hidden rounded-full border border-steel bg-steel-soft",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`${name}'s profile picture`}
        className="size-full object-cover"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    </span>
  )
}
