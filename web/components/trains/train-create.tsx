"use client"

import { useRouter } from "next/navigation"

import { TrainForm } from "@/components/trains/train-form"

/**
 * Create-only wrapper around the shared train form. On success it returns to
 * the list with the new train's code so the list can confirm the save.
 */
export function TrainCreate({ listHref }: { listHref: string }) {
  const router = useRouter()

  return (
    <TrainForm
      onSaved={(train) => {
        const query = new URLSearchParams({ created: train.code })
        router.replace(`${listHref}?${query.toString()}`)
      }}
    />
  )
}
