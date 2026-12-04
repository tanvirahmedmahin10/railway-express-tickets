import type { Metadata } from "next"

import { ComingNext } from "@/components/coming-next"

export const metadata: Metadata = {
  title: "Profile — RailExpress",
  description: "Manage your RailExpress account details.",
}

export default function ProfilePage() {
  return (
    <ComingNext
      eyebrow="Account / Profile"
      title="Profile settings are next."
      description="Name and email edits, password changes, and session management will be collected here. Sign-out already works from the header."
    />
  )
}
