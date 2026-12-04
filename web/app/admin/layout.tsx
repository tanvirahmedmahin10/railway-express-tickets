import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { AccessDenied } from "@/components/access-denied"
import { AdminShell } from "@/components/admin/admin-shell"
import { normalizeRole } from "@/lib/roles"
import { getSessionUser } from "@/lib/server-session"

export const metadata: Metadata = {
  title: "Admin — RailExpress",
  description:
    "RailExpress admin console for master data, bookings, and staff access.",
  robots: {
    index: false,
    follow: false,
  },
}

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const user = await getSessionUser()

  if (!user) {
    redirect("/login?next=/admin")
  }

  const role = normalizeRole(user.role)

  if (role !== "admin") {
    return (
      <AccessDenied
        title="The admin console is admin-only"
        message={`You are signed in as ${user.email} with the ${role} role. Master data, the booking ledger, and role management are limited to admins.`}
      />
    )
  }

  return <AdminShell>{children}</AdminShell>
}
