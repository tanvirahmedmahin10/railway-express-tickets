import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { ComingNext } from "@/components/coming-next"
import { getSessionUser } from "@/lib/server-session"

export const metadata: Metadata = {
  title: "Profile — RailExpress",
  description: "Manage your RailExpress account details.",
}

export default async function ProfilePage() {
  const user = await getSessionUser()

  if (!user) {
    redirect("/login?next=/profile")
  }

  return (
    <ComingNext
      eyebrow="Account / Profile"
      title="Profile settings are next."
      description="Name and email edits, password changes, and session management will be collected here. Sign-out already works from the header."
    />
  )
}
